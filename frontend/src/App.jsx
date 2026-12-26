import { useState } from "react";

import FileExplorer from "./components/FileExplorer";
import LatexEditor from "./components/LatexEditor";
import PDFPreview from "./components/PDFPreview";


function App(){


    const [currentProject,setCurrentProject] = useState("");

    const [currentFile,setCurrentFile] = useState("");

    const [fileContent,setFileContent] = useState("");

    const [pdfUrl,setPdfUrl] = useState("");

    const [isCompiling,setIsCompiling] = useState(false);



    return (

        <div style={{

            display:"flex",

            height:"100vh",

            width:"100vw",

            overflow:"hidden",

            boxSizing:"border-box"

        }}>


            {/* FILE EXPLORER */}

            <div style={{

                width:"20%",

                borderRight:"1px solid gray",

                padding:"10px",

                height:"100vh",

                boxSizing:"border-box"

            }}>


                <FileExplorer

                    setProject={setCurrentProject}

                    setFile={setCurrentFile}

                    setContent={setFileContent}

                />


            </div>





            {/* LATEX EDITOR */}

            <div style={{

                width:"40%",

                padding:"10px",

                height:"100vh",

                boxSizing:"border-box"

            }}>


                <LatexEditor


                    project={currentProject}

                    file={currentFile}

                    content={fileContent}

                    setContent={setFileContent}

                    setPdfUrl={setPdfUrl}

                    isCompiling={isCompiling}

                    setIsCompiling={setIsCompiling}


                />


            </div>





            {/* PDF VIEWER */}

            <div style={{

                width:"40%",

                borderLeft:"1px solid gray",

                padding:"10px",

                height:"100vh",

                boxSizing:"border-box"

            }}>


                <PDFPreview

                    pdf={pdfUrl}

                    isCompiling={isCompiling}

                />


            </div>



        </div>

    );

}


export default App;