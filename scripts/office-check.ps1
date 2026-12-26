$ErrorActionPreference="Stop"
$root=(Get-Location).Path
$xl=New-Object -ComObject Excel.Application
try {
 $book=$xl.Workbooks.Open((Join-Path $root 'reports/Business-case.xlsx'),0,$true)
 $xl.CalculateFull()
 $s=$book.Worksheets.Item('Summary')
 foreach($cell in "C13","D13","E13","E19"){Write-Output "$cell $($s.Range($cell).Value2)"}
 $forecast=$book.Worksheets.Item('Forecast')
 foreach($test in @(@('Expected',-18096.387647,-23574.692358,'Beyond term'),@('Conservative',-53219.228316,-53219.228316,'Beyond term'),@('Optimistic',255788.662977,$null,'1'))){
   $s.Range('C5').Value2=$test[0]
   $xl.CalculateFull()
   if ([math]::Abs($s.Range('E19').Value2-$test[1]) -gt 0.01 -or [math]::Abs($forecast.Range('C31').Value2) -gt 0.0001 -or $forecast.Range('C32').Text -ne $test[3]) {throw "Forecast mismatch $($test[0])"}
   if ($null -ne $test[2] -and [math]::Abs($s.Range('E32').Value2-$test[2]) -gt 0.01) {throw 'Workload mismatch'}
   Write-Output "$($test[0]) $($s.Range('E19').Value2) grouped $($s.Range('E32').Value2) payback $($forecast.Range('C32').Text)"
 }
 $book.Close($false)
} finally {$xl.Quit()}
$ppt=New-Object -ComObject PowerPoint.Application
$deck=$ppt.Presentations.Open((Join-Path $root 'reports/Steering-committee.pptx'),-1,0,0)
try{
 foreach($s in $deck.Slides){
  $s.Export((Join-Path $root "data/page$($s.SlideIndex).png"),"PNG",1280,720)
  foreach($shape in $s.Shapes){
   if($shape.HasTextFrame -and $shape.TextFrame.HasText){
    if($shape.TextFrame.TextRange.BoundHeight -gt $shape.Height+2){Write-Output "Height $($s.SlideIndex) $($shape.Name)"}
   }
  }
 }
}finally{$deck.Close()}
