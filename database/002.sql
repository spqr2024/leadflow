BEGIN;

CREATE OR REPLACE FUNCTION lf.set_status(n bigint,new_state text,operator_name text) RETURNS boolean
LANGUAGE plpgsql
SET search_path = lf, public AS $$
BEGIN
   IF new_state NOT IN ('contacted','won','lost') OR nullif(trim(operator_name),'') IS NULL THEN
    RETURN false;
  END IF;
   UPDATE leads SET state=new_state WHERE id=n AND state IN ('open','contacted') AND state<>new_state;
   IF NOT FOUND THEN
    RETURN false;
  END IF;
   UPDATE deliveries SET state='cancelled' WHERE task='reminder/'||n AND state IN ('queued','retry');
   INSERT INTO audit(lead_id,actor,action) VALUES(n,operator_name,new_state);
   RETURN true;
END $$;
COMMIT;
