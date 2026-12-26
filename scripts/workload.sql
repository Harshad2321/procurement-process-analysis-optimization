WITH signatures AS (
 SELECT doc, ts, usr, activity, count(*) AS edits, count(distinct id) AS lines
 FROM events JOIN items USING(id)
 WHERE amendment AND usr LIKE 'user%' AND year(ts)=2018 AND NOT possible_copy
 GROUP BY doc, ts, usr, activity
)
SELECT sum(edits), count(*), sum(edits) FILTER(lines>1), max(lines)
FROM signatures
