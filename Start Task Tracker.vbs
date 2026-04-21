Set WShell = CreateObject("WScript.Shell")
WShell.Run "cmd /c cd /d ""D:\Task tracker"" && npm run dev", 0, False
Set WShell = Nothing
