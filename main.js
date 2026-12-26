const {
    app,
    BrowserWindow,
    ipcMain,
    dialog
} = require("electron");


const path = require("path");
const fs = require("fs");
const { exec } = require("child_process");
const express = require("express");



// ===============================
// PROJECT LOCATION
// ===============================

// __dirname points inside app.asar once packaged, which is
// read-only. app.getPath("userData") is a real writable
// folder on disk (e.g. %APPDATA%\Under Leaf on Windows).

const userDataPath = app.getPath("userData");

const projectsPath =
path.join(
    userDataPath,
    "projects"
);


if(!fs.existsSync(projectsPath)){

    fs.mkdirSync(
        projectsPath,
        {
            recursive:true
        }
    );

}


const configPath = path.join(userDataPath, "config.json");

let appConfig = {};

if (fs.existsSync(configPath)) {

    try {

        appConfig = JSON.parse(fs.readFileSync(configPath, "utf8"));

    } catch (e) {

        console.error("Error reading config.json:", e);

    }

}



// ===============================
// PDF SERVER
// ===============================

const server = express();


server.use(
    express.static(
        userDataPath
    )
);


server.listen(
    3000,
    ()=>{
        console.log(
            "Server running"
        );
    }
);





// ===============================
// PDFLATEX RESOLUTION
// ===============================

// Prefer the known MiKTeX install location; fall back to PATH
// so this doesn't break on other machines/usernames.

// Prefer MiKTeX's standard install locations (per-user, then
// system-wide); fall back to PATH. Don't hardcode a username --
// this needs to work on any machine, not just the dev box.

const PDFLATEX_CANDIDATES = [

    path.join(

        app.getPath("home"),

        "AppData","Local","Programs","MiKTeX","miktex","bin","x64","pdflatex.exe"

    ),

    "C:\\Program Files\\MiKTeX\\miktex\\bin\\x64\\pdflatex.exe",

    "C:\\Program Files (x86)\\MiKTeX\\miktex\\bin\\x64\\pdflatex.exe"

];


function getPdflatexCommand(){

    for(const candidate of PDFLATEX_CANDIDATES){

        if(fs.existsSync(candidate)){

            return `"${candidate}"`;

        }

    }


    return "pdflatex";

}


function getMiKTeXBinPath(exeName) {

    for (const candidate of PDFLATEX_CANDIDATES) {

        const binDir = path.dirname(candidate);

        const targetExe = path.join(binDir, exeName);

        if (fs.existsSync(targetExe)) {

            return `"${targetExe}"`;

        }

    }

    return exeName; // fallback to PATH

}


function configureAndUpdateLatex() {

    return new Promise((resolve) => {

        const miktexsetupCmd = getMiKTeXBinPath("miktexsetup.exe");

        const initexmfCmd = getMiKTeXBinPath("initexmf.exe");

        const mpmCmd = getMiKTeXBinPath("mpm.exe");

        const miktexCmd = getMiKTeXBinPath("miktex.exe");


        console.log("Post-install: configuring MiKTeX...");


        // Step 1: Set AutoInstall=1 (Always install missing packages automatically without asking)

        exec(`${initexmfCmd} --set-config-value [MPM]AutoInstall=1`, (err1) => {

            if (err1) {

                console.error("Failed to set AutoInstall config:", err1);

            } else {

                console.log("AutoInstall set to 1 successfully.");

            }


            // Step 2: Fetch the list of registered repository mirrors

            console.log("Fetching registered mirrors...");

            exec(`${miktexsetupCmd} --list-repositories`, (err2, stdout2) => {

                let chosenMirror = null;

                if (!err2 && stdout2) {

                    const mirrors = stdout2.split(/\r?\n/).map(line => line.trim()).filter(line => line.startsWith("http"));

                    if (mirrors.length > 0) {

                        // Prioritize Indian/local mirrors if found, otherwise fall back to a random mirror

                        const localMirrors = mirrors.filter(m => m.includes(".in/") || m.includes("cicku.me"));

                        if (localMirrors.length > 0) {

                            chosenMirror = localMirrors[Math.floor(Math.random() * localMirrors.length)];

                        } else {

                            chosenMirror = mirrors[Math.floor(Math.random() * mirrors.length)];

                        }

                    }

                }


                if (!chosenMirror) {

                    // Default stable CTAN mirror fallback (using uppercase CTAN as required by registration check)

                    chosenMirror = "https://mirrors.rit.edu/CTAN/systems/win32/miktex/tm/packages/";

                }


                console.log("Setting repository mirror to:", chosenMirror);


                // Step 3: Set the package manager repository URL

                exec(`${mpmCmd} --set-repository="${chosenMirror}"`, (err3) => {

                    if (err3) {

                        console.error("Failed to set repository URL:", err3);

                    } else {

                        console.log("Repository set successfully.");

                    }


                    // Step 4: Update the package database using the new mirror URL

                    console.log("Updating package database...");

                    exec(`${miktexCmd} packages update-package-database`, (err4) => {

                        if (err4) {

                            console.error("Failed to update package database:", err4);

                        } else {

                            console.log("Package database updated successfully.");

                        }


                        // Step 5: Update the filename database

                        console.log("Updating filename database...");

                        exec(`${initexmfCmd} --update-fndb`, (err5) => {

                            if (err5) {

                                console.error("Failed to update filename database:", err5);

                            } else {

                                console.log("Filename database updated successfully.");

                            }


                            resolve(true);

                        });

                    });

                });

            });

        });

    });

}




// ===============================
// WINDOW
// ===============================


function createWindow(){


    const win =
    new BrowserWindow({

        width:1400,

        height:900,

        icon:path.join(

        __dirname,

        "build",

        "icon.ico"

    ),

        webPreferences:{

            preload:
            path.join(
                __dirname,
                "preload.js"
            ),

            contextIsolation:true,

            nodeIntegration:false

        }

    });



    if(process.env.VITE_DEV_SERVER_URL){

    win.loadURL(
        process.env.VITE_DEV_SERVER_URL
    );

}
else{

    win.loadFile(

        path.join(

            __dirname,

            "frontend/dist/index.html"

        )

    );

}


}
app.whenReady().then(async()=>{

    const latexExists = await checkLatex();

    if (latexExists) {
        const initexmfCmd = getMiKTeXBinPath("initexmf.exe");
        exec(`${initexmfCmd} --set-config-value [MPM]AutoInstall=yes`, (err) => {
            if (err) console.error("Failed to enable AutoInstall on startup:", err);
            else console.log("AutoInstall verified/enabled on startup.");
        });

        if (!appConfig.miktexConfigured) {
            console.log("MiKTeX is installed but not configured by Under Leaf yet. Configuring in background...");
            configureAndUpdateLatex().then(() => {
                appConfig.miktexConfigured = true;
                fs.writeFileSync(configPath, JSON.stringify(appConfig));
                console.log("Background MiKTeX configuration complete.");
            }).catch((e) => {
                console.error("Background MiKTeX configuration failed:", e);
            });
        }
    }

    if(!latexExists){

        dialog.showMessageBoxSync({
            type:"info",
            title:"Installing LaTeX",
            message:
            "MiKTeX is required. Installing now. This may take a few minutes -- please wait."
        });

        const installed = await installLatex();

        if(!installed){
            dialog.showErrorBox(
                "LaTeX Install Failed",
                "Could not install MiKTeX automatically. Please install it manually from miktex.org, then restart Under Leaf."
            );
        }
        else{
            dialog.showMessageBoxSync({
                type:"info",
                title:"Configuring LaTeX",
                message:
                "MiKTeX installed. Optimizing package manager settings and updating database now. Please wait..."
            });

            await configureAndUpdateLatex();
            appConfig.miktexConfigured = true;
            fs.writeFileSync(configPath, JSON.stringify(appConfig));

            dialog.showMessageBoxSync({
                type:"info",
                title:"LaTeX Ready",
                message:
                "MiKTeX installed and configured successfully."
            });
        }
    }

    createWindow();

});


// ===============================
// GET PROJECTS
// ===============================


ipcMain.handle(

"get-projects",

()=>{


    return fs.readdirSync(
        projectsPath
    );


}

);






// ===============================
// DELETE PROJECT
// ===============================

ipcMain.handle(
"delete-project",
(event, name) => {
    if (!name) return false;
    const projectFolder = path.join(projectsPath, name);
    if (fs.existsSync(projectFolder)) {
        fs.rmSync(projectFolder, { recursive: true, force: true });
        return true;
    }
    return false;
}
);

// ===============================
// DELETE FILE
// ===============================

ipcMain.handle(
"delete-file",
(event, data) => {
    if (!data || !data.projectName || !data.filePath) return false;
    const targetFile = path.join(projectsPath, data.projectName, data.filePath);
    if (fs.existsSync(targetFile)) {
        fs.rmSync(targetFile, { recursive: true, force: true });
        return true;
    }
    return false;
}
);

// ===============================
// CREATE PROJECT
// ===============================


ipcMain.handle(

"create-project",

(event,name)=>{


    const projectFolder =

    path.join(

        projectsPath,

        name

    );



    // Create project folder

    fs.mkdirSync(

        projectFolder,

        {
            recursive:true
        }

    );



    // Create folders

    fs.mkdirSync(

        path.join(
            projectFolder,
            "images"
        ),

        {
            recursive:true
        }

    );



    fs.mkdirSync(

        path.join(
            projectFolder,
            "chapters"
        ),

        {
            recursive:true
        }

    );





    // Main tex file


    fs.writeFileSync(

        path.join(

            projectFolder,

            "main.tex"

        ),


`\\documentclass{article}

\\usepackage{graphicx}

\\usepackage{hyperref}


\\begin{document}


\\title{${name}}

\\author{Your Name}

\\date{\\today}


\\maketitle


\\section{Introduction}


Welcome to your project:

${name}



This is the main LaTeX file.



\\input{chapters/introduction}


\\input{chapters/conclusion}



\\bibliographystyle{plain}

\\bibliography{references}



\\end{document}

`

    );





    // Introduction chapter


    fs.writeFileSync(

        path.join(

            projectFolder,

            "chapters",

            "introduction.tex"

        ),


`\\section{Introduction}


This is the introduction chapter of ${name}.


Write your content here.

`

    );





    // Conclusion chapter


    fs.writeFileSync(

        path.join(

            projectFolder,

            "chapters",

            "conclusion.tex"

        ),


`\\section{Conclusion}


This is the conclusion chapter of ${name}.


Write your final thoughts here.

`

    );






    // Bibliography file


    fs.writeFileSync(

        path.join(

            projectFolder,

            "references.bib"

        ),


`@article{example,

author = {Author Name},

title = {Example Article},

year = {2026}

}

`

    );





    return true;


}

);



// ===============================
// GET FILES
// ===============================


function getFilesRecursive(folder, relative = ""){

    let result = [];


    const items = fs.readdirSync(
        folder,
        {
            withFileTypes:true
        }
    );


    for(const item of items){

        const fullPath =
        path.join(
            folder,
            item.name
        );


        const relativePath =
        path.join(
            relative,
            item.name
        );



        if(item.isDirectory()){


            result.push({

                name:item.name,

                path:relativePath,

                type:"folder",

                children:
                getFilesRecursive(
                    fullPath,
                    relativePath
                )

            });


        }

        else{


            result.push({

                name:item.name,

                path:relativePath,

                type:"file"

            });


        }

    }


    return result;

}



ipcMain.handle(

"get-files",

(event,project)=>{


    const folder =
    path.join(
        projectsPath,
        project
    );


    return getFilesRecursive(folder);


}

);


// ===============================
// READ FILE
// ===============================


ipcMain.handle(

"read-file",

(event,data)=>{


    const file =

    path.join(

        projectsPath,

        data.project,

        data.file

    );



    return fs.readFileSync(

        file,

        "utf8"

    );


}

);








// ===============================
// CREATE FILE
// ===============================

ipcMain.handle(

"create-file",

(event,data)=>{


    let folder;



    // TEX files go into chapters

    if(data.fileName.endsWith(".tex")){


        folder = path.join(

            projectsPath,

            data.projectName,

            "chapters"

        );


    }



    // BIB files stay in project root

    else if(data.fileName.endsWith(".bib")){


        folder = path.join(

            projectsPath,

            data.projectName

        );


    }



    // Other files

    else{


        folder = path.join(

            projectsPath,

            data.projectName

        );


    }





    // make sure folder exists

    fs.mkdirSync(

        folder,

        {
            recursive:true
        }

    );





    const filePath =

    path.join(

        folder,

        data.fileName

    );





    let content="";





    if(data.fileName.endsWith(".tex")){


        content =

`\\section{${data.fileName.replace(".tex","")}}


This is the file:

${data.fileName}


Write your content here.

`;

    }


    else if(data.fileName.endsWith(".bib")){


        content =

`@article{example,

author={Author Name},

title={Example},

year={2026}

}

`;

    }


    else{


        content =

`This file is:

${data.fileName}

`;

    }





    fs.writeFileSync(

        filePath,

        content

    );



    return true;


}

);

// ===============================
// IMPORT IMAGE / FILE
// ===============================

ipcMain.handle(

"import-file",

async(event, project)=>{


    const result = await dialog.showOpenDialog({

        properties:[

            "openFile"

        ],

        filters:[

            {
                name:"Images",

                extensions:[
                    "png",
                    "jpg",
                    "jpeg",
                    "gif",
                    "webp"
                ]
            }

        ]

    });



    if(result.canceled){

        return false;

    }




    const source = result.filePaths[0];



    const imagesFolder = path.join(

        projectsPath,

        project,

        "images"

    );



    // create images folder if missing

    fs.mkdirSync(

        imagesFolder,

        {
            recursive:true
        }

    );




    const destination = path.join(

        imagesFolder,

        path.basename(source)

    );




    fs.copyFileSync(

        source,

        destination

    );



    return {

        success:true,

        fileName:path.basename(source)

    };


}

);

// ===============================
// IMPORT DROPPED IMAGE (drag from OS onto the editor)
// ===============================

ipcMain.handle(

"import-dropped-image",

(event,data)=>{


    const imagesFolder = path.join(

        projectsPath,

        data.projectName,

        "images"

    );


    fs.mkdirSync(

        imagesFolder,

        {
            recursive:true
        }

    );


    const destination = path.join(

        imagesFolder,

        path.basename(data.filePath)

    );


    fs.copyFileSync(

        data.filePath,

        destination

    );


    return {

        success:true,

        fileName:path.basename(data.filePath)

    };


}

);

// ===============================
// IMPORT DROPPED FILE (drag from OS onto the explorer)
// ===============================

ipcMain.handle(

"import-dropped-file",

(event,data)=>{


    const fileName = path.basename(data.filePath);

    const ext = fileName.split(".").pop().toLowerCase();


    let folder;


    if(ext === "tex"){

        folder = path.join(projectsPath, data.projectName, "chapters");

    }

    else if(["png","jpg","jpeg","gif","webp"].includes(ext)){

        folder = path.join(projectsPath, data.projectName, "images");

    }

    else{

        folder = path.join(projectsPath, data.projectName);

    }


    fs.mkdirSync(

        folder,

        {
            recursive:true
        }

    );


    const destination = path.join(

        folder,

        fileName

    );


    fs.copyFileSync(

        data.filePath,

        destination

    );


    return {

        success:true,

        fileName:fileName

    };


}

);

// ===============================
// SAVE FILE
// ===============================


ipcMain.handle(

"save-file",

(event,data)=>{


const file =

path.join(

projectsPath,

data.projectName,

data.fileName

);



fs.writeFileSync(

file,

data.content

);



return true;


}

);







// ===============================
// COMPILE LATEX
// ===============================


ipcMain.handle(

"compile-latex",

async(event,data)=>{


    const folder =

    path.join(

        projectsPath,

        data.projectName

    );



    const texFile =

    path.join(

        folder,

        data.fileName

    );



    // save current tex

    fs.writeFileSync(

        texFile,

        data.content

    );



    const pdflatexCmd = getPdflatexCommand();



    return new Promise((resolve)=>{

        // check LaTeX is actually installed before trying to compile
        exec(
            `${pdflatexCmd} --version`,
            (versionError)=>{
                if(versionError){
                    dialog.showErrorBox(
                        "LaTeX Missing",
                        "Please install MiKTeX first."
                    );

                    resolve({
                        success:false,
                        error: "pdflatex not found. Please install MiKTeX."
                    });
                    return;
                }

                console.log("Compiling:");
                console.log(texFile);
                console.log(folder);

                const runCompilation = (isRetry = false) => {
                    exec(
                        `${pdflatexCmd} -interaction=nonstopmode -halt-on-error "${data.mainFile || "main.tex"}"`,
                        {
                            cwd:folder
                        },
                    (error,stdout,stderr)=>{
                        console.log("LATEX OUTPUT:");
                        console.log(stdout);
                        console.log("LATEX ERROR:");
                        console.log(stderr);

                        const outputBase = (data.mainFile || "main.tex").replace(".tex", ".pdf");
                        const pdfPath = path.join(folder, outputBase);

                        if(fs.existsSync(pdfPath)){
                            resolve({
                                success:true,
                                pdf: `http://127.0.0.1:3000/projects/${data.projectName}/${outputBase}?t=${Date.now()}`
                            });
                        }
                        else {
                            const outputText = (stdout || "") + "\n" + (stderr || "");
                            const isMissingPackage = outputText.includes("not found") && (outputText.includes(".sty") || outputText.includes(".cls"));
                            const isNetworkError =
                                isMissingPackage ||
                                outputText.includes("failed to receive from peer") ||
                                outputText.includes("Couldn't connect to server") ||
                                outputText.includes("Timeout was reached") ||
                                outputText.includes("package repository is not registered") ||
                                outputText.includes("does not succeed") ||
                                (error && error.message && (
                                    error.message.includes("failed to receive from peer") ||
                                    error.message.includes("Timeout was reached")
                                ));

                            // pdflatex puts all output in stdout, not stderr.
                            // Extract the most useful error lines for the user.
                            function extractLatexErrors(log) {
                                if (!log) return "PDF was not created.";
                                const lines = log.split(/\r?\n/);
                                const errorLines = [];
                                for (let i = 0; i < lines.length; i++) {
                                    const line = lines[i];
                                    if (
                                        line.startsWith("!") ||
                                        line.includes("Fatal error") ||
                                        line.includes("==> Fatal") ||
                                        line.includes("Undefined control sequence") ||
                                        line.includes("Emergency stop") ||
                                        /^l\.\d+/.test(line)
                                    ) {
                                        errorLines.push(line);
                                        // include the next line for context
                                        if (lines[i + 1]) errorLines.push(lines[i + 1]);
                                    }
                                }
                                if (errorLines.length > 0) {
                                    return errorLines.slice(0, 20).join("\n");
                                }
                                // fallback: last 10 lines
                                return lines.filter(l => l.trim()).slice(-10).join("\n");
                            }

                            if (isNetworkError && !isRetry) {
                                console.log("Detected MiKTeX package connection/database error. Attempting self-healing repair...");
                                configureAndUpdateLatex().then(() => {
                                    console.log("Self-healing complete. Retrying compilation...");
                                    runCompilation(true);
                                }).catch((repairErr) => {
                                    console.error("Self-healing repair failed:", repairErr);
                                    resolve({
                                        success: false,
                                        error: extractLatexErrors(stdout)
                                    });
                                });
                            } else {
                                resolve({
                                    success: false,
                                    error: extractLatexErrors(stdout)
                                });
                            }
                        }
                    });
                };

                runCompilation(false);
            }
        );
    });


}

);

 // latex cheker
function checkLatex(){


    return new Promise((resolve)=>{


        exec(

            `${getPdflatexCommand()} --version`,

            (error)=>{


                if(error){

                    resolve(false);

                }

                else{

                    resolve(true);

                }


            }

        );


    });


}

// latex installer

function installLatex(){


    const installer = path.join(

        process.resourcesPath,

        "installer",

        "miktex-installer.exe"

    );


    return new Promise((resolve)=>{


        exec(

            `"${installer}" --unattended`,

            (error)=>{


                if(error){

                    console.log(error);

                }


                resolve(!error);


            }

        );


    });


}