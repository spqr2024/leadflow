import { db, rows, one, fresh, post } from "./common.mjs";
try {
  console.log(
    await rows("select name,active from engine.workflow_entity order by name"),
  );
  console.log(
    await rows("select channel,state,count(*) from lf.deliveries group by 1,2"),
  );
  console.log(
    await rows(
      'select status,"workflowId",count(*) from engine.execution_entity group by 1,2',
    ),
  );
  if (process.argv[2]) console.log("Received", await post(fresh()));
} finally {
  await db.end();
}
