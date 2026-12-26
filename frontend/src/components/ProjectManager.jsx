import {useState} from "react";


function ProjectManager({refresh}){


const [name,setName]=useState("");



async function create(){


if(!name){

alert("Enter project name");

return;

}



const result =

await window.electronAPI.createProject(name);



if(result){

setName("");

refresh();

}


else{

alert("Project already exists");

}


}



return (

<div>


<input

placeholder="Project name"

value={name}

onChange={(e)=>
setName(e.target.value)
}

/>


<button

onClick={create}

>

Create Project

</button>


</div>

);


}


export default ProjectManager;