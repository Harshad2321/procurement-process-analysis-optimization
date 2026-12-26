-- Segment by clearing events only when no other episode can overlap.
-- Treat matches as temporal candidates. Never allocate the cumulative amount.
with candidates as (
 select id,route,created from cases where ni=nc and ng=ni and ni>1
 and cancels+deletions+adjustments+edits=0
), milestones as (
 select id,route,created,activity,ts,seq,
 coalesce(countif(activity='Clear Invoice') over(partition by id order by ts,seq rows between unbounded preceding and 1 preceding),0)+1 as episode
 from events join candidates using(id)
 where activity in ('Record Invoice Receipt','Record Goods Receipt','Clear Invoice')
), segments as (
 select id,route,episode,created,count(*) as n,count(distinct activity) as distinct_events,
 min(ts) filter(activity='Record Goods Receipt') as gr_time,
 min(ts) filter(activity='Record Invoice Receipt') as ir_time,
 min(ts) filter(activity='Clear Invoice') as clear_time
 from milestones group by all
), checked as (
 select *,lag(clear_time,1,created) over(partition by id order by episode) as prior_clear
 from segments
)
select id,episode,gr_time,ir_time,clear_time,
 epoch(ir_time-gr_time)/86400 as signed_gr_ir_days,
 epoch(clear_time-ir_time)/86400 as ir_clear_days
from checked
qualify bool_and(n=3 and distinct_events=3 and gr_time<>ir_time and
 least(gr_time,ir_time)>prior_clear and clear_time>greatest(gr_time,ir_time)
 and (route='Flexible GR' or (route='GR first' and gr_time<ir_time))) over(partition by id)
order by id,episode
