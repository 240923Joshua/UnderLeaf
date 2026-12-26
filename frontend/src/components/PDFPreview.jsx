function PDFPreview({pdf,isCompiling}){


return (

<div style={{

    height:"100%",

    width:"100%"

}}>


<h3>
PDF Preview
</h3>


{

isCompiling ?

<div style={{

    display:"flex",

    alignItems:"center",

    justifyContent:"center",

    height:"calc(100vh - 80px)",

    fontSize:"14px",

    color:"#666"

}}>

Compiling...

</div>

:

pdf ?

<iframe

src={pdf}

title="PDF Preview"

style={{

    width:"100%",

    height:"calc(100vh - 50px)",

    border:"none"

}}

/>

:

<p>
Compile a document
</p>

}


</div>

);


}


export default PDFPreview;