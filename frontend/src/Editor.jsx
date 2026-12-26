import Editor from "@monaco-editor/react";


function LatexEditor(){

return (

<Editor

height="90vh"

language="latex"

defaultValue=
{
`\\documentclass{article}

\\begin{document}

Hello World

\\end{document}`
}

/>

)

}


export default LatexEditor;