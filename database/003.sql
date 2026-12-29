BEGIN;

CREATE OR REPLACE FUNCTION lf.claim(batch int DEFAULT 6)
RETURNS SETOF lf.deliveries
LANGUAGE sql
SET search_path = lf, public AS $$
 WITH jobs AS (
 SELECT d.id FROM deliveries d
 WHERE d.state='queued' AND d.due<=now()
 AND (d.task NOT LIKE 'reminder/%' OR EXISTS(SELECT 1 FROM leads WHERE id=d.lead_id AND state='open'))
 ORDER BY d.due,d.id LIMIT least(greatest(batch,1),6) FOR UPDATE SKIP LOCKED)
 UPDATE deliveries d SET state='sending',lease=gen_random_uuid(),due=now()+interval '3 minutes',attempts=attempts+1
 FROM jobs WHERE d.id=jobs.id RETURNING d.*;
$$;

CREATE OR REPLACE FUNCTION lf.confirm_receipt(n bigint,operator_name text,receipt text)
RETURNS boolean
LANGUAGE plpgsql
SET search_path = lf, public AS $$
DECLARE j deliveries;
BEGIN
   IF nullif(trim(operator_name),'') IS NULL OR nullif(trim(receipt),'') IS NULL THEN
    RETURN false;
  END IF;
   UPDATE deliveries SET state='sent',error=NULL,external_id=receipt WHERE id=n AND state='manual' RETURNING * INTO j;
   IF NOT FOUND THEN
    RETURN false;
  END IF;
   INSERT INTO audit(lead_id,actor,action,details) VALUES(j.lead_id,operator_name,'confirmed',jsonb_build_object('job',n,'channel',j.channel));
   RETURN true;
END $$;
CREATE TABLE IF NOT EXISTS lf.mock(channel text,task text,attempts int default 0,accepted int default 0,primary key(channel,task));
CREATE TABLE IF NOT EXISTS lf.faults(channel text,task text,mode text,remaining int,primary key(channel,task));

CREATE OR REPLACE FUNCTION lf.mock_fault()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = lf, public AS $$
BEGIN
   UPDATE faults SET task='lead/'||NEW.id WHERE task='event/'||NEW.event_id;
   RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER bind_mock_fault AFTER INSERT ON lf.events FOR EACH ROW EXECUTE FUNCTION lf.mock_fault();
COMMIT;
