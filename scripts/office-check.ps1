$ErrorActionPreference="Stop"
$root=(Get-Location).Path
$xl=New-Object -ComObject Excel.Application
try {
 $book=$xl.Workbooks.Open((Join-Path $root 'reports/Business-case.xlsx'),0,$true)
 $xl.CalculateFull()
 $s=$book.Worksheets.Item('Summary')
 foreach($cell in "C13","D13","E13","E19"){Write-Output "$cell $($s.Range($cell).Value2)"}
 Write-Output $book.Worksheets.Item('Forecast').Range('C31').Value2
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
