const {
    contextBridge,
    ipcRenderer
}=require("electron");



contextBridge.exposeInMainWorld(

"electronAPI",

{

importDroppedImage:(data)=>

ipcRenderer.invoke(

"import-dropped-image",

data

),

importDroppedFile:(data)=>

ipcRenderer.invoke(

"import-dropped-file",

data

),

getProjects:()=>


ipcRenderer.invoke(
"get-projects"
),



createProject:(name)=>

ipcRenderer.invoke(

"create-project",

name

),




getFiles:(project)=>

ipcRenderer.invoke(

"get-files",

project

),





readFile:(data)=>

ipcRenderer.invoke(

"read-file",

data

),





createFile:(data)=>

ipcRenderer.invoke(

"create-file",

data

),





importFile:(project)=>

ipcRenderer.invoke(

"import-file",

project

),





saveFile:(data)=>

ipcRenderer.invoke(

"save-file",

data

),




compile:(data)=>

ipcRenderer.invoke(

"compile-latex",

data

),

deleteProject:(name)=>

ipcRenderer.invoke(

"delete-project",

name

),

deleteFile:(data)=>

ipcRenderer.invoke(

"delete-file",

data

)

}

);