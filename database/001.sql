BEGIN;
CREATE SCHEMA IF NOT EXISTS lf;
SET LOCAL search_path = lf, public;
CREATE TABLE IF NOT EXISTS settings (name text PRIMARY KEY, value text NOT NULL);
CREATE TABLE IF NOT EXISTS contacts (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, email text UNIQUE NOT NULL, name text NOT NULL, crm_id text
);
CREATE TABLE IF NOT EXISTS events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, source text NOT NULL, event_id uuid NOT NULL,
 checksum bytea NOT NULL, payload jsonb NOT NULL, received timestamptz NOT NULL DEFAULT now(),
 duplicates integer NOT NULL DEFAULT 0, UNIQUE(source,event_id)
);
CREATE TABLE IF NOT EXISTS leads (
 id bigint PRIMARY KEY REFERENCES events, contact bigint REFERENCES contacts NOT NULL,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','open','contacted','won','lost')),
 score int CHECK(score BETWEEN 0 AND 100), priority text, reasons jsonb, manager text, summary text,
 due timestamptz, qualified timestamptz
);
CREATE INDEX IF NOT EXISTS pending ON leads(state,due);
CREATE TABLE IF NOT EXISTS deliveries(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, lead_id bigint REFERENCES leads, channel text NOT NULL,
 task text NOT NULL, state text NOT NULL DEFAULT 'queued',attempts integer DEFAULT 0,
 due timestamptz DEFAULT now(), lease uuid, external_id text, error text, payload jsonb NOT NULL, UNIQUE(task,channel)
);
CREATE INDEX IF NOT EXISTS ready_jobs ON deliveries(state,due);
CREATE TABLE IF NOT EXISTS audit(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, at timestamptz DEFAULT now(),
 actor text DEFAULT 'workflow', action text NOT NULL, lead_id bigint REFERENCES leads, details jsonb DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS audit_time ON audit(at);
CREATE TABLE IF NOT EXISTS reports(day date PRIMARY KEY,body jsonb NOT NULL);
INSERT INTO settings VALUES ('interior','Interior manager'),('architecture','Architecture manager'),('consultation','Coordinator'),('crm','on'),('sheets','on'),('telegram','on') ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION lf.intake(b jsonb, supplied text, bytes int)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = lf, public AS $$
DECLARE n bigint; cid bigint; fingerprint bytea:=sha256(convert_to(b::text,'UTF8')); eid text:=b->>'event_id';
BEGIN
  IF NOT EXISTS(SELECT FROM settings WHERE name='secret_hash' AND value=encode(sha256(convert_to(supplied,'UTF8')),'hex')) THEN
    RETURN '{"code":401,"status":"unauthorized"}';
  END IF;
  IF bytes>32768 OR bytes<0 THEN
    RETURN '{"code":413,"status":"too_large"}';
  END IF;
  IF jsonb_typeof(b) IS DISTINCT FROM 'object' OR NOT (b ?& ARRAY['event_id','request_id','name','email','service','source','created_at','timeline','locale','consent','estimate_min_usd','estimate_max_usd'])
   OR b - ARRAY['event_id','request_id','name','email','service','source','created_at','timeline','locale','consent','estimate_min_usd','estimate_max_usd','area_m2','package','comment','project_id'] <> '{}'
   OR NOT coalesce((b->>'source'='forma' AND eid=b->>'request_id' AND eid ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
   AND b->'consent'='true' AND jsonb_typeof(b->'name')='string' AND length(trim(b->>'name')) BETWEEN 1 AND 100
   AND b->>'email' ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' AND length(b->>'email')<=254 AND jsonb_typeof(b->'email')='string'
   AND b->>'created_at' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}([.][0-9]+)?Z$' AND pg_input_is_valid(b->>'created_at','timestamptz')
   AND b->>'locale' IN ('en','uk') AND b->>'timeline' IN ('within_30_days','within_90_days','flexible')
   AND (b->>'project_id' IS NULL OR b->>'project_id' IN ('apt-48','apt-91','house-145','house-230','cafe-76','office-180'))
   AND (b->>'comment' IS NULL OR (jsonb_typeof(b->'comment')='string' AND length(b->>'comment')<=1000))
   AND (b->>'service'='consultation' AND b->>'area_m2' IS NULL AND b->>'package' IS NULL OR
   b->>'service' IN ('interior','architecture') AND jsonb_typeof(b->'area_m2')='number' AND b->>'area_m2' ~ '^[0-9]{2,4}$' AND (b->>'area_m2')::numeric BETWEEN 20 AND 1000 AND b->>'package' IN ('basic','extended'))
   AND jsonb_typeof(b->'estimate_min_usd')='number' AND jsonb_typeof(b->'estimate_max_usd')='number'
   AND b->>'estimate_min_usd' ~ '^[0-9]{1,9}$' AND b->>'estimate_max_usd' ~ '^[0-9]{1,9}$'
   AND (b->>'estimate_min_usd')::numeric <= (b->>'estimate_max_usd')::numeric),false)
   THEN
    RETURN '{"code":422,"status":"invalid"}';
  END IF;
  INSERT INTO events(source,event_id,checksum,payload) VALUES('forma',eid::uuid,fingerprint,b)
   ON CONFLICT DO NOTHING RETURNING id INTO n;
  IF n IS NULL THEN
   UPDATE events SET duplicates=duplicates+1 WHERE source='forma' AND event_id=eid::uuid AND checksum=fingerprint RETURNING id INTO n;
   IF n IS NULL THEN
    RETURN '{"code":409,"status":"conflict"}';
  END IF;
   INSERT INTO audit(action,lead_id) VALUES('duplicate',n);
   RETURN jsonb_build_object('code',200,'status','duplicate','event_id',eid,'lead_id',n);
  END IF;
  INSERT INTO contacts(email,name) VALUES(lower(b->>'email'),trim(b->>'name'))
   ON CONFLICT(email) DO UPDATE SET name=excluded.name RETURNING id INTO cid;
  INSERT INTO leads(id,contact) VALUES(n,cid);
  INSERT INTO audit(action,lead_id) VALUES('pending',n);
  RETURN jsonb_build_object('code',202,'status','accepted','event_id',eid,'lead_id',n);
  EXCEPTION WHEN invalid_text_representation OR numeric_value_out_of_range THEN
    RETURN '{"code":422,"status":"invalid"}';
END $$;

CREATE OR REPLACE FUNCTION lf.qualify(n bigint,parts jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = lf, public AS $$
DECLARE b jsonb; total int; grade text; owner_name text; info jsonb; mins int;
BEGIN
  SELECT payload INTO b FROM events JOIN leads USING(id) WHERE id=n AND state='pending' FOR UPDATE OF leads SKIP LOCKED;
  IF NOT FOUND THEN
    RETURN '{}';
  END IF;
  SELECT sum(value::int) INTO total FROM jsonb_each_text(parts);
  grade:=CASE WHEN total>=70 THEN 'A' WHEN total>=40 THEN 'B' ELSE 'C' END;
  mins:=CASE grade WHEN 'A' THEN 60 WHEN 'B' THEN 240 ELSE 1440 END;
  SELECT value INTO owner_name FROM settings WHERE name=b->>'service';
  owner_name:=coalesce(nullif(owner_name,''),'Unassigned');
  UPDATE leads SET score=total,reasons=parts,priority=grade,manager=owner_name,state='open',
   summary=concat_ws(' · ',b->>'service',b->>'timeline','$'||(b->>'estimate_min_usd'),grade),
   qualified=now(),due=(SELECT received FROM events WHERE id=n)+make_interval(mins=>mins) WHERE id=n;
  info:=jsonb_build_object('lead_id',n,'service',b->>'service','budget',b->'estimate_min_usd','priority',grade,'manager',owner_name,'score',total,'link',coalesce((SELECT value FROM settings WHERE name='card_base'),'http://localhost:8787/leads/')||n);
  INSERT INTO deliveries(lead_id,channel,task,payload) SELECT n,name,'lead/'||n,
   CASE name WHEN 'crm' THEN info||jsonb_build_object('email',lower(b->>'email'),'name',b->>'name') ELSE info END
   FROM settings WHERE name IN ('crm','sheets','telegram') AND value='on' ON CONFLICT DO NOTHING;
  INSERT INTO audit(action,lead_id,details) VALUES('qualified',n,parts);
  IF owner_name='Unassigned' THEN
    INSERT INTO audit(action,lead_id) VALUES('needs_owner',n);
  END IF;
  RETURN info;
END $$;

CREATE OR REPLACE FUNCTION lf.claim(batch int DEFAULT 60)
RETURNS SETOF lf.deliveries
LANGUAGE sql
SET search_path = lf, public AS $$
 UPDATE deliveries SET state='sending',lease=gen_random_uuid(),due=now()+interval '3 minutes',attempts=attempts+1
 WHERE id IN (SELECT id FROM deliveries WHERE state='queued' AND due<=now() ORDER BY due,id LIMIT batch FOR UPDATE SKIP LOCKED) RETURNING *;
$$;

CREATE OR REPLACE FUNCTION lf.finish(n bigint,token uuid,code int,ext text,wait_seconds int DEFAULT 0,crm text DEFAULT '')
RETURNS text
LANGUAGE plpgsql
SET search_path = lf, public AS $$
DECLARE j deliveries; next_state text; reason text; delay_s int;
BEGIN
  SELECT * INTO j FROM deliveries WHERE id=n AND state='sending' AND lease=token FOR UPDATE;
  IF NOT FOUND THEN
    RETURN 'stale';
  END IF;
  IF code BETWEEN 200 AND 299 AND coalesce(ext,'')<>'' THEN
    next_state:='sent';
  reason:='';
  ELSIF (code=0 OR code=408 OR code BETWEEN 200 AND 299) AND j.channel='telegram' THEN
    next_state:='manual';
  reason:='uncertain';
  ELSIF (code IN (0,408,429) OR code>=500 OR code BETWEEN 200 AND 299) AND j.attempts<4 THEN
   next_state:='retry';
  reason:='temporary';
  delay_s:=greatest(wait_seconds,(ARRAY[60,300,1800])[j.attempts]);
  ELSE next_state:='manual';
  reason:=CASE WHEN code IN(401,403,404) THEN 'configuration' ELSE 'review' END;
  END IF;
  UPDATE deliveries SET state=next_state,lease=NULL,external_id=CASE WHEN next_state='sent' THEN ext END,error=reason,due=now()+make_interval(secs=>coalesce(delay_s,0)) WHERE id=n;
  IF j.channel='crm' AND next_state='sent' AND crm<>'' THEN UPDATE contacts SET crm_id=crm WHERE id=(SELECT contact FROM leads WHERE id=j.lead_id);
  END IF;
  INSERT INTO audit(action,lead_id,details) VALUES(next_state,j.lead_id,jsonb_build_object('channel',j.channel,'code',code,'reason',reason,'attempt',j.attempts,'job',n));
  RETURN next_state;
END $$;

CREATE OR REPLACE FUNCTION lf.recover()
RETURNS int
LANGUAGE plpgsql
SET search_path = lf, public AS $$
DECLARE j deliveries; n int;
BEGIN
  FOR j IN SELECT * FROM deliveries WHERE state='sending' AND due<=now() FOR UPDATE SKIP LOCKED LOOP
   PERFORM lf.finish(j.id,j.lease,0,'');
  END LOOP;
  WITH changed AS (UPDATE deliveries SET state='queued' WHERE state='retry' AND due<=now() RETURNING *)
  INSERT INTO audit(action,lead_id,details) SELECT 'requeued',lead_id,jsonb_build_object('job',id) FROM changed;
  GET DIAGNOSTICS n=ROW_COUNT;
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION lf.review(n bigint,operator_name text,confirmed_absent boolean)
RETURNS boolean
LANGUAGE plpgsql
SET search_path = lf, public AS $$
DECLARE j deliveries;
BEGIN
  IF confirmed_absent IS NOT TRUE OR nullif(trim(operator_name),'') IS NULL THEN
    RETURN false;
  END IF;
  UPDATE deliveries SET state='queued',due=now(),attempts=0,error=NULL WHERE id=n AND state='manual' RETURNING * INTO j;
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  INSERT INTO audit(actor,action,lead_id,details) VALUES(operator_name,'manual_repeat',j.lead_id,jsonb_build_object('job',n));
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION lf.followup(clock_at timestamptz DEFAULT now())
RETURNS int
LANGUAGE plpgsql
SET search_path = lf, public AS $$
DECLARE d date:=(clock_at AT TIME ZONE 'Europe/Kyiv')::date; start_at timestamptz:=d::timestamp AT TIME ZONE 'Europe/Kyiv';report jsonb;n int;
BEGIN
  INSERT INTO deliveries(lead_id,channel,task,payload)
  SELECT id,'telegram','reminder/'||id,jsonb_build_object('lead_id',id,'manager',manager,'priority',priority,'type','reminder')
   FROM leads WHERE state='open' AND due<=clock_at AND EXISTS(SELECT FROM settings WHERE name='telegram' AND value='on') ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n=ROW_COUNT;
  IF (clock_at AT TIME ZONE 'Europe/Kyiv')::time >= time '18:00' THEN
   SELECT jsonb_build_object('day',d,'incoming',count(*),'A',count(*) FILTER(WHERE priority='A'),'B',count(*) FILTER(WHERE priority='B'),'C',count(*) FILTER(WHERE priority='C'),
   'overdue',(SELECT count(*) FROM leads WHERE state='open' AND due<=clock_at),
   'sources',(SELECT jsonb_object_agg(source,c) FROM (SELECT source,count(*) c FROM events WHERE received BETWEEN start_at AND clock_at GROUP BY source) s),
   'duplicates',(SELECT count(*) FROM audit WHERE action='duplicate' AND at BETWEEN start_at AND clock_at),
   'delivery',(SELECT jsonb_object_agg(action,c) FROM (SELECT action,count(*) c FROM audit WHERE action IN('manual','retry','sent') AND at BETWEEN start_at AND clock_at GROUP BY action) s))
   INTO report FROM events JOIN leads USING(id) WHERE received BETWEEN start_at AND clock_at;
   INSERT INTO reports VALUES(d,report) ON CONFLICT DO NOTHING;
   IF FOUND AND EXISTS(SELECT FROM settings WHERE name='telegram' AND value='on') THEN
    INSERT INTO deliveries(channel,task,payload) VALUES('telegram','report/'||d,report) ON CONFLICT DO NOTHING;
  END IF;
  END IF;
  RETURN n;
END $$;
COMMIT;
