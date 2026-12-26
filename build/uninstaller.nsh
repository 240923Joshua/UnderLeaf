!macro customUnInstall
  ; Skip prompt if this is an update (not a real uninstall)
  ${if} ${isUpdated}
    Goto done
  ${endIf}

  ; Ask the user if they also want to remove MiKTeX
  MessageBox MB_YESNO|MB_ICONQUESTION \
    "Do you also want to uninstall MiKTeX (LaTeX engine)?$\n$\nChoose Yes to completely remove MiKTeX from this computer.$\nChoose No to keep MiKTeX installed." \
    /SD IDNO \
    IDNO SkipMiKTeX \
    IDYES RemoveMiKTeX

  RemoveMiKTeX:
    ; Kill any running MiKTeX processes before deleting files
    ExecWait 'taskkill /F /IM miktex-console.exe' 
    ExecWait 'taskkill /F /IM pdflatex.exe'
    ExecWait 'taskkill /F /IM xetex.exe'
    ExecWait 'taskkill /F /IM luatex.exe'
    ExecWait 'taskkill /F /IM bibtex.exe'

    ; Delete MiKTeX installation files
    RMDir /r "$LOCALAPPDATA\Programs\MiKTeX"

    ; Delete MiKTeX user data (config, packages, logs)
    RMDir /r "$LOCALAPPDATA\MiKTeX"
    RMDir /r "$APPDATA\MiKTeX"

    MessageBox MB_OK|MB_ICONINFORMATION \
      "MiKTeX has been successfully removed."

    Goto done

  SkipMiKTeX:
    ; User chose to keep MiKTeX
    Goto done

  done:

!macroend
