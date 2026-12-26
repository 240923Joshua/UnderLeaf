import { useEffect, useState } from "react";

function FileExplorer({ setProject, setFile, setContent }) {
    const [projects, setProjects] = useState([]);
    const [tree, setTree] = useState([]);
    const [selectedProject, setSelectedProject] = useState("");
    const [projectName, setProjectName] = useState("");
    const [filename, setFilename] = useState("");

    useEffect(() => {
        loadProjects();
    }, []);

    async function loadProjects() {
        const p = await window.electronAPI.getProjects();
        setProjects(p || []);
    }

    async function createProject() {
        if (!projectName) return;
        await window.electronAPI.createProject(projectName);
        setProjectName("");
        loadProjects();
    }

    async function deleteProject(pName, e) {
        e.stopPropagation();
        if (!window.confirm(`Are you sure you want to delete project "${pName}"?`)) {
            return;
        }
        await window.electronAPI.deleteProject(pName);
        if (selectedProject === pName) {
            setSelectedProject("");
            setProject("");
            setTree([]);
            setFile("");
            setContent("");
        }
        loadProjects();
    }

    async function openProject(project) {
        setSelectedProject(project);
        setProject(project);
        const files = await window.electronAPI.getFiles(project);
        setTree(files || []);
    }

    async function createFile() {
        if (!filename || !selectedProject) return;
        await window.electronAPI.createFile({
            projectName: selectedProject,
            fileName: filename
        });
        setFilename("");
        openProject(selectedProject);
    }

    async function deleteFileNode(node, e) {
        e.stopPropagation();
        if (!window.confirm(`Are you sure you want to delete "${node.name}"?`)) {
            return;
        }
        await window.electronAPI.deleteFile({
            projectName: selectedProject,
            filePath: node.path
        });
        openProject(selectedProject);
    }

    async function addFile() {
        if (!selectedProject) {
            alert("Select a project first");
            return;
        }
        const result = await window.electronAPI.importFile(selectedProject);
        if (result && result.success) {
            setContent(prev =>
                prev + `\n\\includegraphics[width=0.8\\textwidth]{${`images/${result.fileName}`.replace(/\\/g, "/")}}\n`
            );
        }
        openProject(selectedProject);
    }

    async function handleExplorerDrop(event) {
        event.preventDefault();
        if (!selectedProject) {
            alert("Select a project first");
            return;
        }
        const droppedFile = event.dataTransfer.files[0];
        if (!droppedFile) return;

        const result = await window.electronAPI.importDroppedFile({
            projectName: selectedProject,
            filePath: droppedFile.path
        });
        if (result && result.success) {
            openProject(selectedProject);
        }
    }

    function handleNodeDragStart(event, node) {
        event.dataTransfer.effectAllowed = "copy";
        event.dataTransfer.setData(
            "application/x-latex-file",
            JSON.stringify({
                path: node.path,
                name: node.name
            })
        );
    }

    async function openFile(file) {
        if (!file.name.endsWith(".tex") && !file.name.endsWith(".bib")) {
            return;
        }
        const text = await window.electronAPI.readFile({
            project: selectedProject,
            file: file.path
        });
        setFile(file.path);
        setContent(text);
    }

    function FileNode({ node, level = 0 }) {
        if (node.type === "folder") {
            const isProtected = node.name === "images" || node.name === "chapters";
            return (
                <div style={{ marginLeft: level * 15, marginTop: "5px" }}>
                    <div style={{ fontSize: "14px", fontWeight: "600", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>📁 {node.name}</span>
                        {!isProtected && (
                            <button
                                onClick={(e) => deleteFileNode(node, e)}
                                title="Delete Folder"
                                style={{ background: "transparent", border: "none", color: "#ff4d4d", cursor: "pointer", fontSize: "12px", padding: "2px 5px" }}
                            >
                                🗑️
                            </button>
                        )}
                    </div>
                    <div>
                        {node.children && node.children.map(child => (
                            <FileNode key={child.path} node={child} level={level + 1} />
                        ))}
                    </div>
                </div>
            );
        }

        return (
            <div
                style={{
                    marginLeft: level * 15 + 10,
                    fontSize: "13px",
                    padding: "3px 0",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between"
                }}
                onClick={() => openFile(node)}
                draggable
                onDragStart={(e) => handleNodeDragStart(e, node)}
            >
                <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    {node.name.endsWith(".tex") ? "📄" : node.name.endsWith(".bib") ? "📚" : "🖼️"}
                    {node.name}
                </span>
                <button
                    onClick={(e) => deleteFileNode(node, e)}
                    title="Delete File"
                    style={{ background: "transparent", border: "none", color: "#ff4d4d", cursor: "pointer", fontSize: "12px", padding: "2px 5px" }}
                >
                    🗑️
                </button>
            </div>
        );
    }

    return (
        <div
            onDrop={handleExplorerDrop}
            onDragOver={(e) => e.preventDefault()}
            style={{
                height: "100%",
                maxHeight: "95vh",
                overflowY: "auto",
                overflowX: "hidden",
                paddingRight: "8px"
            }}
        >
            <h3 style={{ marginTop: 0 }}>Projects</h3>

            <div style={{ display: "flex", gap: "5px", marginBottom: "10px" }}>
                <input
                    placeholder="Project name"
                    value={projectName}
                    onChange={e => setProjectName(e.target.value)}
                    style={{ flex: 1 }}
                />
                <button onClick={createProject}>Create</button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "5px", marginBottom: "15px" }}>
                {projects.map(p => (
                    <div
                        key={p}
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            background: selectedProject === p ? "#e0e0e0" : "transparent",
                            borderRadius: "4px",
                            padding: "2px 5px"
                        }}
                    >
                        <button
                            onClick={() => openProject(p)}
                            style={{
                                background: "none",
                                border: "none",
                                textAlign: "left",
                                cursor: "pointer",
                                fontWeight: selectedProject === p ? "bold" : "normal",
                                flex: 1
                            }}
                        >
                            📁 {p}
                        </button>
                        <button
                            onClick={(e) => deleteProject(p, e)}
                            title="Delete Project"
                            style={{ background: "transparent", border: "none", color: "#ff4d4d", cursor: "pointer", fontSize: "12px" }}
                        >
                            🗑️
                        </button>
                    </div>
                ))}
            </div>

            <h3>Files</h3>

            <div style={{ display: "flex", gap: "5px", marginBottom: "5px" }}>
                <button onClick={addFile}>Import File</button>
            </div>

            <div style={{ display: "flex", gap: "5px", marginBottom: "10px" }}>
                <input
                    placeholder="chapter.tex"
                    value={filename}
                    onChange={e => setFilename(e.target.value)}
                    style={{ flex: 1 }}
                />
                <button onClick={createFile}>Create</button>
            </div>

            <div>
                {tree.map(node => (
                    <FileNode key={node.path} node={node} level={0} />
                ))}
            </div>
        </div>
    );
}

export default FileExplorer;