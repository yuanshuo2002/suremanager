Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "D:\DeepBlue\AIProjects\SureManager"
WshShell.Run "cmd /c npm run dev", 0, False
Set WshShell = Nothing