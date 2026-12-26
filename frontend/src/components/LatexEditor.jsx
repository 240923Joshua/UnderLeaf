import Editor from "@monaco-editor/react";
import { useEffect, useRef } from "react";


function LatexEditor({

    project,

    file,

    content,

    setContent,

    setPdfUrl,

    isCompiling,

    setIsCompiling

}) {


const editorRef = useRef(null);


function insertAtCursor(text){


    if(editorRef.current){


        editorRef.current.trigger(

            "drop",

            "type",

            {text}

        );


        editorRef.current.focus();


    }

    else{


        setContent((content || "") + text);


    }

}



async function saveFile(){


    if(!project || !file){

        console.log("No file selected");

        return;

    }



    await window.electronAPI.saveFile({

        projectName: project,

        fileName: file,

        content: content || ""

    });


    console.log("File saved");

}





async function compile(){


    if(!project || !file){

        alert("Open a file first");

        return;

    }


    if(isCompiling){

        return; // already running, ignore repeat clicks

    }


    setIsCompiling(true);


    try{


        const result =

        await window.electronAPI.compile({

            projectName: project,

            fileName: file,

            content: content || "",

            mainFile: "main.tex"

        });



        console.log(result);



        if(result.success){


            setPdfUrl(result.pdf);


        }

        else{


            console.log(result.error);


            alert(

                "Compilation failed:\n\n" +

                (result.error || "Unknown error")

            );


        }


    }

    finally{


        setIsCompiling(false);


    }


}





// AUTO SAVE

useEffect(()=>{


    if(!content){

        return;

    }


    const timer = setTimeout(()=>{


        saveFile();


    },3000);



    return ()=>{


        clearTimeout(timer);

    };


},[content]);







const IMAGE_EXT = ["png","jpg","jpeg","gif","webp"];



function toLatexPath(p){


    return p.replace(/\\/g,"/");


}



function latexSnippetFor(path,name){


    const cleanPath = toLatexPath(path);


    const ext = name.split(".").pop().toLowerCase();


    if(ext === "tex"){

        return `\n\\input{${cleanPath}}\n`;

    }


    if(ext === "bib"){

        return `\n\\bibliography{${cleanPath.replace(/\.bib$/,"")}}\n`;

    }


    if(IMAGE_EXT.includes(ext)){

        return `\n\\includegraphics[width=0.8\\textwidth]{${cleanPath}}\n`;

    }


    return `\n% ${name}\n`;

}



async function handleDrop(event){

    event.preventDefault();


    // 1) internal drag from the FileExplorer tree

    const internal = event.dataTransfer.getData("application/x-latex-file");


    if(internal){


        const node = JSON.parse(internal);


        insertAtCursor(

            latexSnippetFor(node.path,node.name)

        );


        return;

    }



    // 2) external OS drag (image files from outside the app)

    const droppedFile = event.dataTransfer.files[0];


    if(!droppedFile){

        return;

    }


    // only allow images

    const allowed = [

        "image/png",

        "image/jpeg",

        "image/jpg",

        "image/webp",

        "image/gif"

    ];


    if(!allowed.includes(droppedFile.type)){

        alert("Only images allowed");

        return;

    }



    // send image to Electron

    const result =

    await window.electronAPI.importDroppedImage({

        projectName: project,

        filePath: droppedFile.path

    });



    if(result.success){


        insertAtCursor(

            `\n\\includegraphics[width=0.8\\textwidth]{${toLatexPath(`images/${result.fileName}`)}}\n`

        );


    }

}







// CTRL + S

useEffect(()=>{


    function handleSave(event){


        if(

            event.ctrlKey &&

            event.key === "s"

        ){


            event.preventDefault();


            saveFile();


        }


    }



    window.addEventListener(

        "keydown",

        handleSave

    );



    return ()=>{


        window.removeEventListener(

            "keydown",

            handleSave

        );


    };


},[content,project,file]);







return (

<div

onDrop={handleDrop}

onDragOver={(e)=>e.preventDefault()}

style={{

height:"100%"

}}

>


<div>


<button

onClick={saveFile}

>

Save

</button>



<button

onClick={compile}

disabled={isCompiling}

>

{isCompiling ? "Compiling..." : "Compile"}

</button>


</div>




<Editor


height="calc(100% - 50px)"


language="latex"


theme="vs-dark"



value={content || ""}



onMount={(editor)=>{


    editorRef.current = editor;


}}



onChange={(value)=>{


    setContent(

        value || ""

    );


}}



options={{

    automaticLayout:true,

    readOnly:false

}}


/>



</div>

);


}


export default LatexEditor;