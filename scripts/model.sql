SET TimeZone='UTC';
SET threads=4;
SET memory_limit='3GB';
ATTACH 'data/stage.db' AS src (READ_ONLY);
CREATE TABLE items AS FROM src.items;
CREATE TABLE events AS
WITH w AS (
 SELECT *,lag(ts) over(partition by id order by seq) prior_source,
 row_number() over(partition by id,ts,activity,actor,usr,amount order by seq)>1 possible_copy,
 lag(activity) over timeline prev, lag(ts) over timeline prior_ts,
 lag(activity,2) over timeline two_back
 FROM src.events
 WINDOW timeline AS (partition by id order by ts,seq)
)
SELECT *, epoch(ts-prior_ts)/86400 gap,
 ts<'2017-01-01' OR ts>='2019-01-19' suspect,
 activity IN ('Change Price','Change Quantity') amendment
FROM w ORDER BY id,ts,seq;

CREATE TABLE cases AS
WITH agg AS (
 SELECT id,count(*) n,count(distinct activity) steps,
 string_agg(activity,' → ' order by ts,seq) path,
 countif(possible_copy) copies,countif(prior_source>ts) inversions,countif(suspect) unusual,
 countif(gap=0) ties,countif(usr is null or usr in ('NONE','','UNKNOWN')) missing,
 countif(prev=activity) repeats,countif(two_back=activity and prev<>activity) loops,
 countif(amendment) edits,countif(amendment and usr like 'user%' and year(ts)=2018 and not possible_copy) touches,
 countif(starts_with(activity,'Cancel')) cancels,
 countif(activity='Delete Purchase Order Item') deletions,
 countif(activity in ('Record Subsequent Invoice','Vendor creates debit memo','Change Currency')) adjustments,
 countif(activity='Remove Payment Block') releases,
 countif(activity='Record Goods Receipt') ng,countif(activity='Record Invoice Receipt') ni,
 countif(activity='Clear Invoice') nc,countif(activity='Create Purchase Order Item') np,
 min(ts) filter(activity='Create Purchase Order Item') created,
 min(ts) filter(activity='Record Goods Receipt') goods,
 min(ts) filter(activity='Record Invoice Receipt') invoice,
 min(ts) filter(activity='Clear Invoice') cleared,
 max(amount) filter(activity='Create Purchase Order Item') po,
 max(amount) filter(activity='Record Goods Receipt') gv,
 max(amount) filter(activity='Record Invoice Receipt') ivalue
 FROM events GROUP BY id
), b AS (
 SELECT *,created::date opened,strftime(created,'%Y-%m') cohort,
 CASE WHEN gr='true' and iv='true' THEN 'GR first'
 WHEN scenario='Consignment' THEN 'Consignment'
 WHEN gr='true' THEN 'Flexible GR'
 WHEN gr='false' and iv='false' THEN 'Two way' ELSE 'Unknown' END route,
 epoch(cleared-created)/86400 cycle_raw,
 created>='2018-01-01' and created<'2018-10-01' and scenario<>'Consignment' mature,
 dense_rank() over(order by path) variant
 FROM items JOIN agg USING(id)
), c AS (
 SELECT *,case when cycle_raw>=0 and route!='Consignment' then cycle_raw end as days,
 CASE WHEN mature THEN coalesce(cycle_raw between 0 and 90,false)::int end hit,
 CASE WHEN route='Consignment' and (ni+nc)>0 THEN 'Consignment invoice'
 WHEN gr='true' AND nc>0 AND (ng=0 OR cleared<goods) THEN 'Clear before or without GR'
 WHEN nc>0 AND (ni=0 OR cleared<invoice) THEN 'Clear before or without IR'
 WHEN route='GR first' AND ni>0 AND (ng=0 OR invoice<goods) THEN 'IR before or without GR'
 WHEN nc>0 AND (cleared=goods OR cleared=invoice) THEN 'Tied milestones'
 ELSE 'No sequence flag' END control,
 route in ('Flexible GR','GR first','Two way') and np=1 and ni=1 and nc=1 and ng=(gr='true')::int
 and cancels+deletions+adjustments+edits=0 and po>0 and ivalue is not null and (ng=0 or gv is not null)
 and invoice>=created and cleared>=invoice and (ng=0 or (goods>=created and cleared>=goods)) comparable
 FROM b
)
SELECT *,case when comparable then greatest(abs(po-ivalue),coalesce(abs(po-gv),0),coalesce(abs(ivalue-gv),0)) end delta,
 CASE WHEN comparable and delta>1 THEN 'Gap above 1'
 WHEN comparable THEN 'Within 1' WHEN route='Consignment' THEN 'Separate process'
 WHEN nc=0 THEN 'No clear observed' ELSE 'Complex or insufficient' END recon,
 CASE WHEN comparable THEN epoch(cleared-invoice)/86400 END ir_days,
 CASE WHEN comparable and ng=1 THEN epoch(invoice-goods)/86400 END gr_ir,
 CASE WHEN edits>0 and cancels>0 THEN 'Both' WHEN edits>0 THEN 'Amendment'
 WHEN cancels>0 THEN 'Cancellation' ELSE 'Neither' END intervention
FROM c ORDER BY id;
CREATE UNIQUE INDEX case_lookup ON cases(id);
CREATE INDEX event_lookup ON events(id);
CREATE VIEW suppliers AS SELECT DISTINCT vendor,alias FROM items;
CREATE VIEW variants AS SELECT DISTINCT variant,path FROM cases;
