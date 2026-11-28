import React, { useState, useEffect, useContext, useRef } from "react";
import { UserContext } from "../context/user.context";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "../config/axios";
import {
  initializeSocket,
  receiveMessage,
  sendMessage,
} from "../config/socket";
import Markdown from "markdown-to-jsx";
import { getWebContainer } from "../config/Webcontainer";
import Editor from "@monaco-editor/react";
import TerminalComponent from "../components/TerminalComponent";

function SyntaxHighlightedCode(props) {
  const ref = useRef(null);

  React.useEffect(() => {
    if (ref.current && props.className?.includes("lang-") && window.hljs) {
      window.hljs.highlightElement(ref.current);
      ref.current.removeAttribute("data-highlighted");
    }
  }, [props.className, props.children]);

  return <code {...props} ref={ref} />;
}

const resolveFile = (tree, path) => {
   if (!path) return null;
   const parts = path.split('/');
   let current = tree;
   for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (!current[part]) return null;
      if (i === parts.length - 1) {
         return current[part];
      }
      if (!current[part].directory) return null;
      current = current[part].directory;
   }
   return null;
}

const updateFileInTree = (tree, path, content) => {
   const newTree = structuredClone(tree);
   const parts = path.split('/');
   let current = newTree;
   for (let i = 0; i < parts.length - 1; i++) {
        if (!current[parts[i]]) current[parts[i]] = { directory: {} };
        current = current[parts[i]].directory;
   }
   if (current[parts[parts.length - 1]]) {
      current[parts[parts.length - 1]].file.contents = content;
   }
   return newTree;
}

const deleteItemInTree = (tree, path) => {
   const newTree = structuredClone(tree);
   const parts = path.split('/');
   let current = newTree;
   for (let i = 0; i < parts.length - 1; i++) {
        if (!current[parts[i]]) return newTree;
        current = current[parts[i]].directory;
   }
   delete current[parts[parts.length - 1]];
   return newTree;
}

const mergeFileTrees = (target, source) => {
   let merged = structuredClone(target || {});
   for (const key in source) {
      if (source[key].directory && merged[key] && merged[key].directory) {
         merged[key] = { directory: mergeFileTrees(merged[key].directory, source[key].directory) };
      } else {
         merged[key] = structuredClone(source[key]);
      }
   }
   return merged;
};

const createItemInTree = (tree, path, isFolder) => {
   const newTree = structuredClone(tree);
   const parts = path.split('/');
   let current = newTree;
   for (let i = 0; i < parts.length - 1; i++) {
        if (!current[parts[i]]) current[parts[i]] = { directory: {} };
        current = current[parts[i]].directory;
   }
   
   const itemName = parts[parts.length - 1];
   if (isFolder) {
       current[itemName] = { directory: {} };
   } else {
       current[itemName] = { file: { contents: "" } };
   }
   return newTree;
}

const writeTreeToWebContainer = async (container, tree, path = "") => {
    for (const key in tree) {
        const item = tree[key];
        const fullPath = path ? `${path}/${key}` : key;
        if (item.file) {
            try {
               await container.fs.writeFile(fullPath, item.file.contents || "");
            } catch (e) {
               console.error("Failed to write AI file to container", fullPath, e);
            }
        } else if (item.directory) {
            try {
               await container.fs.mkdir(fullPath, { recursive: true });
            } catch {
               // Ignore existing directory errors
            }
            await writeTreeToWebContainer(container, item.directory, fullPath);
        }
    }
};

const builtinModules = [
  "fs", "path", "http", "https", "url", "crypto", "os", "events", 
  "stream", "util", "child_process", "cluster", "assert", "buffer", 
  "dns", "net", "tls", "zlib", "readline", "dgram"
];

const extractDependencies = (tree) => {
   let allCode = "";
   const traverse = (node) => {
      Object.keys(node || {}).forEach(key => {
         const item = node[key];
         if (item && item.directory) {
            traverse(item.directory);
         } else if (item && item.file && (key.endsWith('.js') || key.endsWith('.jsx'))) {
            allCode += "\n" + item.file.contents;
         }
      })
   }
   traverse(tree);

   const userPackages = new Set();
   const importRegex = /from\s+['"]([^'"]+)['"]/g;
   const requireRegex = /require\(['"]([^'"]+)['"]\)/g;

   let match;
   while ((match = importRegex.exec(allCode)) !== null) userPackages.add(match[1]);
   while ((match = requireRegex.exec(allCode)) !== null) userPackages.add(match[1]);

   return Array.from(userPackages)
       .filter(pkg => !pkg.startsWith('.') && !pkg.startsWith('/'))
       .map(pkg => pkg.split('/')[0].startsWith('@') ? pkg.split('/').slice(0, 2).join('/') : pkg.split('/')[0])
       .filter(pkg => !builtinModules.includes(pkg));
}

const normalizeFileTree = (tree) => {
    let normalized = {};
    const walk = (node, currentPath) => {
        Object.keys(node || {}).forEach(key => {
            const item = node[key];
            const fullPath = currentPath ? `${currentPath}/${key}` : key;
            if (item && item.file) {
                const parts = fullPath.split('/');
                let curr = normalized;
                for(let i=0; i<parts.length-1; i++){
                    if(!curr[parts[i]]) curr[parts[i]] = {directory: {}};
                    curr = curr[parts[i]].directory;
                }
                curr[parts[parts.length-1]] = { file: item.file };
            } else if (item && item.directory) {
                const parts = fullPath.split('/');
                let curr = normalized;
                for(let i=0; i<parts.length-1; i++){
                    if(!curr[parts[i]]) curr[parts[i]] = {directory: {}};
                    curr = curr[parts[i]].directory;
                }
                if(!curr[parts[parts.length-1]]) curr[parts[parts.length-1]] = {directory: {}};
                walk(item.directory.childFilesOrFolders || item.directory, fullPath);
            } else if (item && item.type === "directory" && item.children) {
                const parts = fullPath.split('/');
                let curr = normalized;
                for(let i=0; i<parts.length-1; i++){
                    if(!curr[parts[i]]) curr[parts[i]] = {directory: {}};
                    curr = curr[parts[i]].directory;
                }
                if(!curr[parts[parts.length-1]]) curr[parts[parts.length-1]] = {directory: {}};
                walk(item.children, fullPath);
            }
        });
    };
    walk(tree, "");
    return normalized;
};

const FileTreeRenderer = ({ node, path, currentFile, setCurrentFile, setOpenFiles, openFiles, handleDelete, expandedFolders, toggleFolder, handleCreateFile, handleCreateFolder }) => {
  return (
    <div className={path ? "pl-4 border-l border-gray-700 ml-2" : ""}>
      {Object.keys(node || {}).map((key) => {
        const item = node[key];
        const itemPath = path ? `${path}/${key}` : key;
        const isDir = !!item.directory;
        const isExpanded = expandedFolders[itemPath];

        if (isDir) {
           return (
             <div key={itemPath}>
               <div 
                 className="flex items-center justify-between w-full p-2 cursor-pointer hover:bg-gray-800 text-gray-300 transition-colors group"
                 onClick={(e) => toggleFolder(e, itemPath)}
               >
                 <div className="flex items-center gap-2 overflow-hidden whitespace-nowrap text-ellipsis">
                    <i className={isExpanded ? "ri-folder-open-fill text-yellow-500" : "ri-folder-fill text-yellow-500 shrink-0"}></i>
                    <p className="font-semibold text-sm truncate">{key}</p>
                 </div>
                 <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                   <button onClick={(e) => { e.stopPropagation(); handleCreateFile(itemPath); }} className="p-1 px-1 text-gray-400 hover:text-white" title="New File Inside">
                      <i className="ri-file-add-line text-sm"></i>
                   </button>
                   <button onClick={(e) => { e.stopPropagation(); handleCreateFolder(itemPath); }} className="p-1 px-1 text-gray-400 hover:text-white" title="New Nested Folder">
                      <i className="ri-folder-add-line text-sm"></i>
                   </button>
                   <button onClick={(e) => { e.stopPropagation(); handleDelete(itemPath); }} className="p-1 px-1 text-gray-400 hover:text-red-400" title="Delete Folder">
                      <i className="ri-delete-bin-line text-sm"></i>
                   </button>
                 </div>
               </div>
               {isExpanded && (
                 <FileTreeRenderer 
                    node={item.directory} 
                    path={itemPath}
                    currentFile={currentFile}
                    setCurrentFile={setCurrentFile}
                    setOpenFiles={setOpenFiles}
                    openFiles={openFiles}
                    handleDelete={handleDelete}
                    expandedFolders={expandedFolders}
                    toggleFolder={toggleFolder}
                    handleCreateFile={handleCreateFile}
                    handleCreateFolder={handleCreateFolder}
                 />
               )}
             </div>
           )
        }

        return (
          <div
            key={itemPath}
            className={`flex items-center justify-between w-full p-2 cursor-pointer tree-element transition-colors hover:bg-gray-800 ${currentFile === itemPath ? "bg-gray-700 text-white" : "text-gray-400"}`}
            onClick={(e) => {
              e.stopPropagation();
              setCurrentFile(itemPath);
              setOpenFiles([...new Set([...openFiles, itemPath])]);
            }}
          >
            <div className="flex items-center gap-2 overflow-hidden whitespace-nowrap text-ellipsis">
                <i className="ri-file-code-line text-blue-400 shrink-0"></i>
                <p className="font-semibold text-sm truncate">{key}</p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(itemPath);
              }}
              className="z-10 p-1 px-2 text-gray-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ opacity: currentFile === itemPath ? 1 : undefined }}
              title="Delete File"
            >
              <i className="ri-delete-bin-line"></i>
            </button>
          </div>
        )
      })}
    </div>
  )
}
const handleEditorWillMount = (monaco) => {
  monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
    target: monaco.languages.typescript.ScriptTarget.Latest,
    allowNonTsExtensions: true,
    moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
    module: monaco.languages.typescript.ModuleKind.CommonJS,
    noEmit: true,
    esModuleInterop: true,
    jsx: monaco.languages.typescript.JsxEmit.React,
    reactNamespace: "React",
    allowJs: true,
  });
};

const Project = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Redirect to home if accessed directly without project context via URL bar
  useEffect(() => {
      if (!location.state || !location.state.project) {
          navigate("/");
      }
  }, [location, navigate]);

  const [isSidePanelOpen, setIsSidePanelOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [promptModal, setPromptModal] = useState({ isOpen: false, type: 'file', parentPath: '', value: '' });
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, type: '', payload: null, message: '' });
  const [alertModal, setAlertModal] = useState({ isOpen: false, type: 'info', message: '' });
  const [selectedUserId, setSelectedUserId] = useState(new Set());
  const [project, setProject] = useState(location.state?.project || {});
  const [message, setMessage] = useState("");
  const { user } = useContext(UserContext);
  const messageBox = useRef(null);
  const fileInputRef = useRef(null);
  const fileUpdateTimeoutRef = useRef(null);

  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [fileTree, setFileTree] = useState({});
  const [onlineUsers, setOnlineUsers] = useState([]);

  const [expandedFolders, setExpandedFolders] = useState({});
  const [isListening, setIsListening] = useState(false);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const recognitionRef = useRef(null);

  const toggleVoiceRecording = () => {
    if (isListening) {
      if (recognitionRef.current) recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setAlertModal({ isOpen: true, type: 'error', message: "Speech recognition is not supported in this browser." });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        }
      }
      if (finalTranscript) {
          setMessage(prev => prev + (prev ? " " : "") + finalTranscript);
      }
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const [isGeneratingDoc, setIsGeneratingDoc] = useState(false);

  const handleAutoDoc = async () => {
    setIsGeneratingDoc(true);
    setAlertModal({ isOpen: true, type: 'info', message: "AI is analyzing project and generating README.md... (may take up to 30s)" });
    try {
        const res = await axios.post("/projects/auto-doc", { fileTree });
        if (res.data && res.data.readme) {
             // Directly inject README.md at the root — works whether it exists or not
             const newTree = {
                 ...structuredClone(fileTree),
                 "README.md": { file: { contents: res.data.readme } }
             };
             setFileTree(newTree);
             saveFileTree(newTree);
             setCurrentFile("README.md");
             setOpenFiles(prev => [...new Set([...prev, "README.md"])]);
             setAlertModal({ isOpen: true, type: 'success', message: "README.md successfully generated and opened!" });
        } else {
             setAlertModal({ isOpen: true, type: 'error', message: "AI returned an empty response. Please try again." });
        }
    } catch (err) {
        console.error(err);
        const errMsg = err.response?.data?.error || "Failed to generate documentation. AI might be busy, please try again.";
        setAlertModal({ isOpen: true, type: 'error', message: errMsg });
    } finally {
        setIsGeneratingDoc(false);
    }
  };

  const [isDeploying, setIsDeploying] = useState(false);
  const [deployStep, setDeployStep] = useState(0);
  const [deployUrl, setDeployUrl] = useState("");

  const handleDeployToIPFS = async () => {
      setIsDeploying(true);
      setDeployStep(1); // Compiling
      setDeployUrl("");
      
      try {
          setDeployStep(2); // Uploading to IPFS
          const res = await axios.post("/projects/deploy", { fileTree });
          
          if (res.data && res.data.url) {
              setDeployStep(3); // Verifying
              setDeployUrl(res.data.url);
              setTimeout(() => {
                  setDeployStep(4); // Done
              }, 1000);
          }
      } catch (err) {
          console.error(err);
          setIsDeploying(false);
          setAlertModal({ 
              isOpen: true, 
              type: 'error', 
              message: err.response?.data?.error || "Failed to deploy to IPFS." 
          });
      }
  };

  const [isSyncing, setIsSyncing] = useState(false);

  const handleSyncExplorer = async () => {
     if (!webContainer) return;
     setIsSyncing(true);
     
     const buildTreeFromFs = async (path = '') => {
        let tree = {};
        try {
           const entries = await webContainer.fs.readdir(path || '/', { withFileTypes: true });
           for (const entry of entries) {
               if (['node_modules', '.npm', 'dist', '.git'].includes(entry.name)) continue;
               
               const fullPath = path ? `${path}/${entry.name}` : entry.name;
               if (entry.isDirectory()) {
                   tree[entry.name] = { directory: await buildTreeFromFs(fullPath) };
               } else {
                   if (!fullPath.match(/\.(png|jpe?g|gif|svg|ico|mp4|webm|wav|mp3|zip|pdf|exe|dll)$/i)) {
                       try {
                           const contents = await webContainer.fs.readFile(fullPath, 'utf-8');
                           tree[entry.name] = { file: { contents } };
                       } catch (e) {
                           console.log(`Failed to read file ${fullPath}`, e);
                       }
                   } else {
                       tree[entry.name] = { file: { contents: "/* Binary file not displayable */" } };
                   }
               }
           }
        } catch (e) {
            console.error("Failed to read", path, e);
        }
        return tree;
     };

     try {
         const syncedTree = await buildTreeFromFs();
         if (Object.keys(syncedTree).length === 0) {
             setAlertModal({ isOpen: true, type: 'warning', message: "WebContainer is empty. Sync aborted to prevent wiping files." });
             setIsSyncing(false);
             return;
         }
         setFileTree(syncedTree);
         saveFileTree(syncedTree);
     } catch (e) {
         console.error(e);
     } finally {
         setIsSyncing(false);
     }
  };

  const toggleFolder = (e, path) => {
      e.stopPropagation();
      setExpandedFolders(prev => ({
          ...prev,
          [path]: !prev[path]
      }));
  }

  const handlePromptSubmit = (e) => {
      e.preventDefault();
      if (!promptModal.value) return;
      
      const path = promptModal.parentPath ? `${promptModal.parentPath}/${promptModal.value}` : promptModal.value;
      
      let newTree;
      if (promptModal.type === 'file') {
          newTree = createItemInTree(fileTree, path, false);
          setCurrentFile(path);
          setOpenFiles([...new Set([...openFiles, path])]);
          if (webContainer) {
              webContainer.fs.writeFile(path, "").catch(e => console.error("Failed to sync file creation", e));
          }
      } else {
          newTree = createItemInTree(fileTree, path, true);
          if (webContainer) {
              webContainer.fs.mkdir(path, { recursive: true }).catch(e => console.error("Failed to sync folder creation", e));
          }
      }
      
      setFileTree(newTree);
      saveFileTree(newTree);
      
      if (promptModal.parentPath) {
          setExpandedFolders(prev => ({...prev, [promptModal.parentPath]: true}));
      }
      
      setPromptModal({ isOpen: false, type: 'file', parentPath: '', value: '' });
  };

  const handleConfirmAction = () => {
      if (confirmModal.type === 'remove_collaborator') {
          axios
            .put("/projects/remove-user", {
              projectId: location.state.project._id,
              userIdToRemove: confirmModal.payload,
            })
            .then((res) => {
              setProject(res.data.project); 
            })
            .catch((err) => {
              console.log(err);
            });
      } else if (confirmModal.type === 'delete_item') {
           const pathToRemove = confirmModal.payload;
           const newFileTree = deleteItemInTree(fileTree, pathToRemove);
           setFileTree(newFileTree);
           saveFileTree(newFileTree);
           const newOpenFiles = openFiles.filter(f => f !== pathToRemove && !f.startsWith(pathToRemove + '/'));
           setOpenFiles(newOpenFiles);
           if (currentFile === pathToRemove || currentFile?.startsWith(pathToRemove + '/')) {
             setCurrentFile(newOpenFiles.length > 0 ? newOpenFiles[0] : null);
           }
           if (webContainer) {
               webContainer.fs.rm(pathToRemove, { recursive: true, force: true }).catch(e => console.error("Failed to delete from webcontainer", e));
           }
      }
      setConfirmModal({ isOpen: false, type: '', payload: null, message: '' });
  };

  const handleCreateNewFile = (parentPath = "") => {
      setPromptModal({ isOpen: true, type: 'file', parentPath, value: '' });
  };

  const handleCreateNewFolder = (parentPath = "") => {
       setPromptModal({ isOpen: true, type: 'folder', parentPath, value: '' });
  };

  const [currentFile, setCurrentFile] = useState(null);
  const [openFiles, setOpenFiles] = useState([]);

  const handleAutoInstallDependencies = () => {
    const deps = extractDependencies(fileTree);
    if (deps.length === 0) {
       setAlertModal({ isOpen: true, type: 'info', message: "No external NPM dependencies found in your codebase to automatically inject!" });
       return;
    }

    let packageJson = resolveFile(fileTree, "package.json");
    let pkgObj = { name: "project", version: "1.0.0", dependencies: {} };
    
    if (packageJson && packageJson.file) {
        try {
           pkgObj = JSON.parse(packageJson.file.contents);
        } catch(err) {
           console.error("Invalid existing package.json, merging aggressively", err);
        }
    }
    
    if (!pkgObj.dependencies) pkgObj.dependencies = {};
    
    let added = 0;
    deps.forEach(dep => {
       if (!pkgObj.dependencies[dep]) {
          pkgObj.dependencies[dep] = "*";
          added++;
       }
    });
    
    if (added === 0) {
       setAlertModal({ isOpen: true, type: 'info', message: "All dynamically detected dependencies are already present in your package.json!" });
       return;
    }

    const newTree = updateFileInTree(fileTree, "package.json", JSON.stringify(pkgObj, null, 2));
    setFileTree(newTree);
    saveFileTree(newTree);
    
    setAlertModal({ isOpen: true, type: 'success', message: `Successfully injected ${added} new package(s) into package.json! Click Run again to install them via npm.` });
  };

  const handleScanCode = async () => {
    const resolved = resolveFile(fileTree, currentFile);
    if (!resolved || !resolved.file) return;

    setIsScanning(true);
    setAiScanFeedback(null);
    setAlertModal({ isOpen: true, type: 'info', message: "Scanning code for vulnerabilities and Big-O..." });

    try {
        const res = await axios.post("/projects/ai-scan", {
            code: resolved.file.contents,
            filename: currentFile
        });
        setAiScanFeedback(res.data.report);
        setAlertModal({ isOpen: false, type: '', message: '' });
    } catch (err) {
        console.error(err);
        setAlertModal({ isOpen: true, type: 'error', message: "Failed to scan code. AI might be busy." });
    } finally {
        setIsScanning(false);
    }
  };

  const [webContainer, setWebContainer] = useState(null);
  const [iframeUrl, setIframeUrl] = useState(null);
  const [isPreviewMaximized, setIsPreviewMaximized] = useState(false);
  const [webLoadingState, setWebLoadingState] = useState(false);
  const [webLoadingProgress, setWebLoadingProgress] = useState(0);
  const [webLoadingMessage, setWebLoadingMessage] = useState("");

  const [runProcess, setRunProcess] = useState(null);
  const [executionOutput, setExecutionOutput] = useState(null);
  const [customInput, setCustomInput] = useState("");
  const [showExecutionPanel, setShowExecutionPanel] = useState(false);
  const [terminals, setTerminals] = useState([]);
  const [activeTerminalId, setActiveTerminalId] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [aiScanFeedback, setAiScanFeedback] = useState(null);

  const handleUserClick = (id) => {
    setSelectedUserId((prevSelectedUserId) => {
      const newSelectedUserId = new Set(prevSelectedUserId);
      if (newSelectedUserId.has(id)) {
        newSelectedUserId.delete(id);
      } else {
        newSelectedUserId.add(id);
      }
      return newSelectedUserId;
    });
  };

  function addCollaborators() {
    if (!location.state?.project?._id) return;

    axios
      .put("/projects/add-user", {
        projectId: location.state.project._id,
        users: Array.from(selectedUserId),
      })
      .then((res) => {
        console.log(res.data);
        setIsModalOpen(false);
      })
      .catch((err) => {
        console.log(err);
      });
  }

  function removeCollaborator(userIdToRemove) {
    if (!location.state?.project?._id) return;
    setConfirmModal({ isOpen: true, type: 'remove_collaborator', payload: userIdToRemove, message: 'Are you sure you want to remove this collaborator?' });
  }

  const send = () => {
    sendMessage("project-message", {
      message,
      sender: user,
    });
    setMessages((prevMessages) => [...prevMessages, { sender: user, message }]);
    setIsAiThinking(true);
    setMessage("");
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("image", file);

    axios.post("/projects/upload-chat-image", formData, {
      headers: { "Content-Type": "multipart/form-data" }
    })
    .then((res) => {
      const fullImageUrl = `${import.meta.env.VITE_API_URL}${res.data.imageUrl}`;
      const msgData = {
        message: fullImageUrl,
        sender: user,
        isImage: true
      };
      sendMessage("project-message", msgData);
      setMessages((prev) => [...prev, msgData]);
      setIsAiThinking(true);
      
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = "";
    })
    .catch((err) => console.log(err));
  };

  function WriteAiMessage(message) {
    try {
      let cleanMsg = (message || "").toString();
      const jsonMatch = cleanMsg.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
         cleanMsg = jsonMatch[1];
      } else {
         const firstBrace = cleanMsg.indexOf('{');
         const lastBrace = cleanMsg.lastIndexOf('}');
         if (firstBrace !== -1 && lastBrace !== -1) {
            cleanMsg = cleanMsg.substring(firstBrace, lastBrace + 1);
         }
      }
      const messageObject = JSON.parse(cleanMsg);
      return (
        <div className="p-3 mt-1 overflow-auto text-sm text-gray-200 border rounded-lg bg-[#09090b] border-white/5">
          <Markdown
            children={messageObject.text}
            options={{
              overrides: {
                code: SyntaxHighlightedCode,
              },
            }}
          />
        </div>
      );
    } catch {
      let fallbackText = message;
      try {
        const match = (message || "").toString().match(/"text"\s*:\s*"([\s\S]*?)"\s*,\s*"fileTree"/);
        if (match && match[1]) {
          fallbackText = match[1].replace(/\\n/g, '\n').replace(/\\"/g, '"');
        }
      } catch {
        // Keep original message if regex fallback fails
      }

      return (
        <div className="p-3 mt-1 overflow-auto text-sm text-gray-200 border rounded-lg bg-[#09090b] border-white/5">
          <Markdown
            children={fallbackText}
            options={{
              overrides: {
                code: SyntaxHighlightedCode,
              },
            }}
          />
        </div>
      );
    }
  }

  const activeProjectId = location.state?.project?._id || project._id;

  useEffect(() => {
    if (!activeProjectId) return;

    initializeSocket(activeProjectId);

    getWebContainer().then((container) => {
      setWebContainer(container);
      console.log("container started");
    });

    receiveMessage("file-tree-update", (data) => {
        if (data.fileTree) {
            setFileTree(data.fileTree);
            getWebContainer().then(container => {
                if (container) {
                    writeTreeToWebContainer(container, normalizeFileTree(data.fileTree));
                }
            });
        }
    });

    receiveMessage("online-users", (data) => {
        setOnlineUsers(data || []);
    });

    receiveMessage("project-message", (data) => {
      console.log(data);
      if (data.sender._id == "ai") {
        setIsAiThinking(false);
        try {
          let cleanMsg = (data.message || "").toString();
          const jsonMatch = cleanMsg.match(/```json\s*([\s\S]*?)\s*```/);
          if (jsonMatch) {
             cleanMsg = jsonMatch[1];
          } else {
             const firstBrace = cleanMsg.indexOf('{');
             const lastBrace = cleanMsg.lastIndexOf('}');
             if (firstBrace !== -1 && lastBrace !== -1) {
                cleanMsg = cleanMsg.substring(firstBrace, lastBrace + 1);
             }
          }
          const message = JSON.parse(cleanMsg);
          console.log(message);
          const normalizedTree = normalizeFileTree(message.fileTree || {});
          
          if (message.fileTree) {
             setFileTree(prevTree => {
                const mergedTree = mergeFileTrees(prevTree || {}, normalizedTree);

                // Write only the AI's newly generated files to avoid wiping node_modules via .mount()
                getWebContainer().then(container => {
                  if (container) {
                    writeTreeToWebContainer(container, normalizedTree);
                  }
                });

                // Auto-save the merged AI fileTree
                axios.put("/projects/update-file-tree", {
                  projectId: activeProjectId,
                  fileTree: mergedTree,
                }).catch(err => console.error("Failed to save AI file tree", err));

                return mergedTree;
             });
          }
        } catch (err) {
          console.error("AI response JSON parse error:", err);
        }
        setMessages((prevMessages) => [...prevMessages, data]);
      } else {
        setMessages((prevMessages) => [...prevMessages, data]);
      }
    });

    axios
      .get(`/projects/get-project/${activeProjectId}`)
      .then((res) => {
        console.log(res.data.project);
        setProject(res.data.project);
        setFileTree(normalizeFileTree(res.data.project.fileTree || res.data.project.filetree || {}));
        if (res.data.project.messages) {
          setMessages(res.data.project.messages);
        }
      });

    axios
      .get("/users/all", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      })
      .then((res) => {
        console.log("Fetched users:", res.data);
        setUsers(res.data.users || res.data.allusers || []);
      })
      .catch((err) => {
        console.log("Error fetching users:", err);
        setUsers([]);
      });
  }, [activeProjectId]);

  function saveFileTree(ft) {
    if (!location.state?.project?._id && !project._id) return;
    
    sendMessage("file-tree-update", { fileTree: ft });
    
    axios
      .put("/projects/update-file-tree", {
        projectId: location.state?.project?._id || project._id,
        fileTree: ft,
      })
      .then((res) => {
        console.log(res.data);
      })
      .catch((err) => {
        console.log(err);
      });
  }

  useEffect(() => {
    if (messageBox.current) {
      messageBox.current.scrollTop = messageBox.current.scrollHeight;
    }
  }, [messages]);


  if (!location.state || !location.state.project) {
    return <div className="w-screen h-screen bg-black text-white flex items-center justify-center">Redirecting...</div>;
  }

  return (
    <main className="flex w-screen h-screen text-gray-200 bg-[#09090b] font-sans selection:bg-[#a3e635] selection:text-black">
      <section className="relative flex flex-col h-screen bg-[#111113] border-r border-white/5 left min-w-96 z-10 shadow-[2px_0_15px_rgba(0,0,0,0.5)]">
        <header className="absolute top-0 z-10 flex items-center justify-between w-full p-3 px-5 bg-[#111113]/80 backdrop-blur-md border-b border-white/5">
          <div className="flex gap-2">
            <button className="flex items-center gap-2 p-2 text-sm font-semibold text-gray-300 transition-colors rounded-lg hover:text-[#a3e635] hover:bg-[#a3e635]/10" onClick={() => setIsModalOpen(true)}>
              <i className="mr-1 text-lg ri-user-add-line"></i>
              <p>Add collaborator</p>
            </button>
            <button className="flex items-center gap-2 p-2 px-4 text-sm font-bold text-black bg-gradient-to-r from-[#a3e635] to-green-500 transition-all rounded-lg hover:from-[#bbf7d0] hover:to-green-400 shadow-lg shadow-[#a3e635]/20 hover:shadow-[#a3e635]/40" onClick={handleDeployToIPFS}>
              <i className="text-lg ri-rocket-line"></i>
              <p>Deploy to Web3</p>
            </button>
          </div>
          <button
            onClick={() => setIsSidePanelOpen(!isSidePanelOpen)}
            className="p-2 text-gray-400 transition-colors rounded-lg hover:text-[#a3e635] hover:bg-[#a3e635]/10"
          >
            <i className="text-lg ri-group-line"></i>
          </button>
        </header>
        <div className="relative flex flex-col flex-grow h-full pb-12 conversation-area pt-14">

          <div
            ref={messageBox}
            className="flex flex-col flex-grow max-h-full gap-2 p-2 overflow-auto message-box scrollbar-hide"
          >
            {messages.map((msg, index) => {
              const isSender = msg.sender._id === user._id.toString();
              return (
                <div
                  key={index}
                  className={`w-fit max-w-sm rounded-xl p-3 flex flex-col shadow-sm ${
                    isSender ? "ml-auto bg-[#a3e635] text-black rounded-br-sm" : "bg-[#18181b] border border-white/5 text-gray-200 rounded-bl-sm"
                  }`}
                >
                  <small className={`text-[10px] font-bold tracking-wide uppercase mb-1 ${isSender ? "text-black/60" : "text-gray-500"}`}>{msg.sender.email}</small>
                  <div className="text-sm">
                    {msg.sender._id === "ai" ? (
                      WriteAiMessage(msg.message)
                    ) : msg.isImage ? (
                      <img src={msg.message} alt="upload" className="max-w-[250px] rounded-md mt-2 cursor-pointer" onClick={() => window.open(msg.message, '_blank')} />
                    ) : (
                      <p>{msg.message}</p>
                    )}
                  </div>
                </div>
              );
            })}
            {isAiThinking && (
              <div className="w-fit max-w-sm rounded-xl p-3 flex flex-col shadow-sm bg-[#18181b] border border-white/5 text-gray-200 rounded-bl-sm mb-2 ml-2">
                 <small className="text-[10px] font-bold tracking-wide uppercase mb-1 text-gray-500">AI</small>
                 <div className="flex space-x-1.5 items-center mt-2 mb-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                 </div>
              </div>
            )}
          </div>

          <div className="absolute bottom-0 flex w-full p-4 bg-gradient-to-t from-[#111113] via-[#111113] to-transparent inputField">
            <div className="flex w-full bg-[#18181b] border border-white/5 rounded-xl overflow-hidden shadow-lg">
              <input 
                type="file" 
                ref={fileInputRef} 
                style={{ display: "none" }} 
                accept="image/*" 
                onChange={handleImageUpload} 
              />
              <button 
                onClick={() => fileInputRef.current.click()} 
                className="px-4 text-gray-400 hover:text-[#a3e635] hover:bg-white/5 transition-colors"
                title="Upload Image"
              >
                <i className="text-lg ri-image-add-line"></i>
              </button>
              <button 
                onClick={toggleVoiceRecording} 
                className={`px-4 transition-colors ${isListening ? 'text-red-500 animate-pulse bg-red-500/10' : 'text-gray-400 hover:text-[#a3e635] hover:bg-white/5'}`}
                title="Voice Dictation"
              >
                <i className="text-lg ri-mic-line"></i>
              </button>
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="flex-grow p-3.5 text-sm text-white bg-transparent outline-none placeholder-gray-500"
                type="text"
                placeholder="Message AI or collaborators..."
                onKeyDown={(e) => e.key === 'Enter' && send()}
              />
              <button onClick={send} className="px-5 text-black bg-[#a3e635] hover:bg-[#bbf7d0] transition-colors font-bold">
                <i className="text-lg ri-send-plane-fill"></i>
              </button>
            </div>
          </div>
        </div>
        <div
          className={`sidePanel w-full h-full flex flex-col gap-2 bg-[#111113] absolute transition-transform duration-300 ease-in-out z-20 ${
            isSidePanelOpen ? "translate-x-0" : "-translate-x-full"
          } top-0`}
        >
          <header className="flex items-center justify-between p-3 px-5 border-b bg-[#111113] border-white/5">
            <h1 className="text-sm font-bold tracking-wider text-gray-300 uppercase">Collaborators</h1>

            <button
              onClick={() => setIsSidePanelOpen(!isSidePanelOpen)}
              className="p-2 text-gray-400 transition-colors rounded-lg hover:text-[#a3e635] hover:bg-white/5"
            >
              <i className="text-xl ri-close-line"></i>
            </button>
          </header>
          <div className="flex flex-col gap-2 p-2 users">
            {Array.isArray(project?.users) &&
              project.users.map((collaborator) => (
                <div
                  key={collaborator._id}
                  className="flex items-center justify-between p-2 rounded-md cursor-pointer user hover:bg-gray-800 group"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-12 h-12 text-xl text-white bg-gray-600 rounded-full">
                      <i className="ri-user-fill"></i>
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <h1 className="text-lg font-semibold">{collaborator.email}</h1>
                        {onlineUsers.some(u => u._id === collaborator._id) && (
                          <span className="flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold tracking-widest text-[#a3e635] uppercase bg-[#a3e635]/10 rounded-full">
                             <span className="w-1.5 h-1.5 bg-[#a3e635] rounded-full animate-pulse"></span>
                             Online
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {collaborator._id !== user._id && (
                    <button
                      onClick={() => removeCollaborator(collaborator._id)}
                      className="p-2 text-red-500 rounded-md hover:bg-red-600 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Remove Collaborator"
                    >
                      <i className="ri-delete-bin-line"></i>
                    </button>
                  )}
                </div>
              ))}
          </div>
        </div>
      </section>

      <section className="flex flex-grow h-full bg-[#09090b] right overflow-hidden">
        <div className="flex flex-col h-full bg-[#111113] border-r border-white/5 explorer w-64 shrink-0">
          <div className="flex items-center justify-between p-3 px-4 border-b bg-[#111113] border-white/5">
             <h3 className="text-[10px] font-bold text-gray-500 tracking-widest uppercase">
                Explorer
             </h3>
             <div className="flex items-center gap-1">
               <button 
                 onClick={handleSyncExplorer}
                 disabled={isSyncing}
                 className={`p-1 px-1.5 text-gray-400 hover:text-[#a3e635] hover:bg-white/5 rounded transition-colors ${isSyncing ? 'animate-spin text-[#a3e635]' : ''}`} title="Sync with Terminal">
                 <i className="text-sm ri-refresh-line"></i>
               </button>
               <button 
                 onClick={() => handleCreateNewFile("")}
                 className="p-1 px-1.5 text-gray-400 hover:text-[#a3e635] hover:bg-white/5 rounded transition-colors" title="New File">
                 <i className="text-sm ri-file-add-line"></i>
               </button>
               <button 
                 onClick={() => handleCreateNewFolder("")}
                 className="p-1 px-1.5 text-gray-400 hover:text-[#a3e635] hover:bg-white/5 rounded transition-colors" title="New Folder">
                 <i className="text-sm ri-folder-add-line"></i>
               </button>
             </div>
          </div>
          <div className="w-full flex-grow overflow-auto py-2 file-tree relative">
             <div className="flex justify-between items-center px-4 mb-2">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Explorer</p>
                <button 
                  onClick={handleAutoDoc} 
                  disabled={isGeneratingDoc}
                  className="flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-black bg-[#a3e635] rounded hover:bg-[#bbf7d0] transition-all disabled:opacity-50 uppercase tracking-wider shadow-[0_0_10px_rgba(163,230,53,0.2)]"
                  title="Generate Auto-Doc"
                >
                  <i className="ri-magic-line"></i>
                  {isGeneratingDoc ? "Generating..." : "Auto-Doc 🪄"}
                </button>
             </div>
             <FileTreeRenderer 
                node={fileTree}
                path=""
                currentFile={currentFile}
                setCurrentFile={setCurrentFile}
                setOpenFiles={setOpenFiles}
                openFiles={openFiles}
                expandedFolders={expandedFolders}
                toggleFolder={toggleFolder}
                handleCreateFile={handleCreateNewFile}
                handleCreateFolder={handleCreateNewFolder}
                handleDelete={(pathToRemove) => {
                   setConfirmModal({ isOpen: true, type: 'delete_item', payload: pathToRemove, message: `Are you sure you want to delete ${pathToRemove}?` });
                }}
             />
          </div>
        </div>

        <div className="flex flex-col flex-grow h-full code-editor shrink min-w-0 bg-[#09090b]">
          <div className="flex justify-between w-full border-b bg-[#09090b] border-white/5 top overflow-hidden">
            <div className="flex flex-1 min-w-0 overflow-x-auto scrollbar-hide">
              {openFiles.map((file, index) => (
                <div
                  key={index}
                  onClick={() => setCurrentFile(file)}
                  className={`open-file cursor-pointer py-3 px-5 flex items-center w-fit shrink-0 gap-3 border-r border-white/5 transition-colors text-sm ${
                    currentFile === file ? "bg-[#18181b] text-[#a3e635] border-t-2 border-t-[#a3e635]" : "text-gray-400 hover:bg-white/5 hover:text-gray-200 border-t-2 border-t-transparent"
                  }`}
                >
                  <p className="font-medium tracking-wide whitespace-nowrap">{file}</p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const newOpenFiles = openFiles.filter(f => f !== file);
                      setOpenFiles(newOpenFiles);
                      if (currentFile === file) {
                        setCurrentFile(newOpenFiles.length > 0 ? newOpenFiles[0] : null);
                      }
                    }}
                    className="p-1 text-gray-500 rounded hover:text-red-400 transition-colors"
                  >
                    <i className="ri-close-line"></i>
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3 p-2 px-4 actions shrink-0">
              {!currentFile?.endsWith('.cpp') && (
                <button
                  onClick={handleAutoInstallDependencies}
                  className="px-3 py-1.5 text-xs font-bold tracking-wide text-black uppercase transition-all rounded bg-[#a3e635] hover:bg-[#bbf7d0] hover:shadow-[0_0_10px_rgba(163,230,53,0.3)]"
                  title="Automatically fix package.json with imported npm modules"
                >
                  Auto Dep
                </button>
              )}
              {currentFile && resolveFile(fileTree, currentFile) && (
                <button
                  onClick={handleScanCode}
                  disabled={isScanning}
                  className="px-3 py-1.5 text-xs font-bold tracking-wide text-white uppercase transition-all bg-[#09090b] border border-cyan-500/50 rounded hover:bg-cyan-500/10 hover:border-cyan-500 hover:shadow-[0_0_10px_rgba(6,182,212,0.3)] disabled:opacity-50 flex items-center gap-1"
                  title="Scan for Security Vulnerabilities and Big-O Complexity"
                >
                  <i className="ri-shield-check-fill text-cyan-500"></i>
                  {isScanning ? "Scanning..." : "Scan Code"}
                </button>
              )}
              {['.js', '.cpp'].some(ext => currentFile?.endsWith(ext)) && resolveFile(fileTree, currentFile) && (
                <button
                  onClick={async () => {
                    const resolved = resolveFile(fileTree, currentFile);
                    if (!resolved) return;
                    setIsExecuting(true);
                    setShowExecutionPanel(true);
                    setExecutionOutput("Executing...");
                    
                    const ext = currentFile.split('.').pop();
                    const language = ext === 'js' ? 'javascript' : 'cpp';
                    const code = resolved.file?.contents || "";

                    try {
                      const res = await axios.post("/projects/execute", {
                        language,
                        code,
                        input: customInput
                      });
                      
                      const { output, stderr, error } = res.data;
                      let finalOutput = "";
                      if (error) finalOutput += `Error: ${error}\n`;
                      if (stderr) finalOutput += `Stderr: ${stderr}\n`;
                      if (output) finalOutput += output;
                      
                      setExecutionOutput(finalOutput || "Execution finished with no output.");
                    } catch (err) {
                      setExecutionOutput(`Request Failed: ${err.message}`);
                    } finally {
                      setIsExecuting(false);
                    }
                  }}
                  disabled={isExecuting}
                  className="px-4 py-1.5 text-xs font-bold tracking-wide text-[#a3e635] uppercase transition-all bg-transparent border border-[#a3e635] rounded hover:bg-[#a3e635]/10 disabled:opacity-50 shadow-[0_0_10px_rgba(163,230,53,0.1)]"
                >
                  {isExecuting ? "Running..." : "Run File"}
                </button>
              )}
              {!currentFile?.endsWith('.cpp') && (
                <button
                  onClick={async () => {
                    setIframeUrl(null);
                    await webContainer.mount(fileTree);

                    setWebLoadingState(true);
                    setWebLoadingProgress(0);
                    setWebLoadingMessage("Initializing WebContainer...");
                    setIframeUrl(null); // Clear previous iframe

                    // Start progress simulation
                    let progress = 0;
                    const progressInterval = setInterval(() => {
                        progress += Math.floor(Math.random() * 8) + 2;
                        if (progress > 95) progress = 95;
                        setWebLoadingProgress(progress);
                    }, 800);

                    const getPackageDirs = (tree, currentPath = "") => {
                      let dirs = [];
                      for (const key in tree) {
                        const item = tree[key];
                        const subPath = currentPath ? `${currentPath}/${key}` : key;
                        if (item.file && key === "package.json") {
                          dirs.push(currentPath);
                        } else if (item.directory) {
                          dirs = dirs.concat(getPackageDirs(item.directory, subPath));
                        } else if (item.type === "directory" && item.children) {
                          dirs = dirs.concat(getPackageDirs(item.children, subPath));
                        }
                      }
                      return dirs;
                    };

                    const packageDirs = getPackageDirs(fileTree);
                    console.log("Found package.json in directories:", packageDirs);

                    // Kill previous processes
                    if (runProcess) {
                      if (Array.isArray(runProcess)) {
                        runProcess.forEach(p => p.kill());
                      } else {
                        runProcess.kill();
                      }
                    }

                    // Install dependencies sequentially to avoid conflicts
                    for (const dir of packageDirs) {
                      setWebLoadingMessage(`Downloading dependencies...`);
                      console.log(`Installing dependencies in: ${dir || 'root'}`);
                      const installProcess = await webContainer.spawn("npm", ["install"], dir ? { cwd: dir } : undefined);
                      
                      installProcess.output.pipeTo(
                        new WritableStream({
                          write(chunk) {
                            console.log(`[${dir || 'root'} install]`, chunk);
                          },
                        })
                      );
                      
                      await installProcess.exit;
                    }

                    // Start all servers
                    let processes = [];
                    for (const dir of packageDirs) {
                      setWebLoadingMessage(`Starting your project...`);
                      
                      let hasDevScript = false;
                      try {
                         const packageJsonPath = dir ? `${dir}/package.json` : 'package.json';
                         const packageJsonStr = await webContainer.fs.readFile(packageJsonPath, 'utf-8');
                         const packageJson = JSON.parse(packageJsonStr);
                         if (packageJson.scripts && packageJson.scripts.dev) {
                             hasDevScript = true;
                         }
                      } catch (e) {
                         console.log("Could not read package.json scripts", e);
                      }

                      const args = hasDevScript ? ["run", "dev"] : ["start"];
                      console.log(`Starting server in: ${dir || 'root'} with npm ${args.join(' ')}`);
                      const startProcess = await webContainer.spawn("npm", args, dir ? { cwd: dir } : undefined);
                      
                      startProcess.output.pipeTo(
                        new WritableStream({
                          write(chunk) {
                            console.log(`[${dir || 'root'} start]`, chunk);
                          },
                        })
                      );
                      
                      processes.push(startProcess);
                    }
                    
                    setRunProcess(processes);

                    webContainer.on("server-ready", (port, url) => {
                      console.log("Server ready on port:", port, url);
                      clearInterval(progressInterval);
                      setWebLoadingProgress(100);
                      setWebLoadingMessage("Project is ready!");

                      setTimeout(() => {
                          setWebLoadingState(false);
                          
                          setIframeUrl(prev => {
                              // If this new port is the Vite dev server or preview, always prefer it!
                              if ([5173, 4173].includes(port)) {
                                  return url;
                              }
                              // If we already have a Vite frontend port, keep it
                              if (prev && (prev.includes('--5173') || prev.includes('--4173'))) {
                                  return prev;
                              }
                              // If we don't have Vite, accept other common frontend ports
                              if ([3000, 3001, 8080].includes(port)) {
                                  if (prev && (prev.includes('--3000') || prev.includes('--3001') || prev.includes('--8080'))) {
                                      return prev;
                                  }
                                  return url;
                              }
                              // If it's a backend port (5000, 8000) and we don't have anything else, use it
                              if (!prev && [5000, 8000].includes(port)) {
                                  return url;
                              }
                              // Otherwise, just return what we had or the new url
                              return prev || url;
                          });
                      }, 1000); // Small delay to show 100% completion
                    });
                  }}
                  className="px-5 py-1.5 text-xs font-bold tracking-wide text-black uppercase transition-all rounded bg-[#a3e635] hover:bg-[#bbf7d0] shadow-[0_0_10px_rgba(163,230,53,0.2)] hover:shadow-[0_0_15px_rgba(163,230,53,0.4)]"
                >
                  Run Web
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col flex-grow max-w-full overflow-hidden bg-[#09090b] bottom shrink relative">
            {resolveFile(fileTree, currentFile) && (
              <div className="flex-grow h-full overflow-hidden code-editor-area">
                <Editor
                  height="100%"
                  path={currentFile}
                  language={
                    currentFile.endsWith('.js') || currentFile.endsWith('.jsx') ? 'javascript' :
                    currentFile.endsWith('.ts') || currentFile.endsWith('.tsx') ? 'typescript' :
                    currentFile.endsWith('.html') ? 'html' :
                    currentFile.endsWith('.css') ? 'css' :
                    currentFile.endsWith('.json') ? 'json' :
                    currentFile.endsWith('.cpp') ? 'cpp' : 'plaintext'
                  }
                  theme="vs-dark"
                  value={resolveFile(fileTree, currentFile).file?.contents || ""}
                  onChange={(value) => {
                    const newTree = updateFileInTree(fileTree, currentFile, value || "");
                    setFileTree(newTree);
                    
                    if (fileUpdateTimeoutRef.current) {
                        clearTimeout(fileUpdateTimeoutRef.current);
                    }
                    
                    fileUpdateTimeoutRef.current = setTimeout(() => {
                        saveFileTree(newTree);
                        if (webContainer) {
                            webContainer.fs.writeFile(currentFile, value || "").catch(e => console.error("Sync error", e));
                        }
                    }, 500);
                  }}
                  beforeMount={handleEditorWillMount}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    wordWrap: "off",
                    scrollBeyondLastLine: false,
                    padding: { top: 16 },
                    suggestOnTriggerCharacters: true,
                    quickSuggestions: true,
                    snippetSuggestions: "inline"
                  }}
                  loading={<div className="flex items-center justify-center h-full text-gray-500">Loading Editor...</div>}
                />
              </div>
            )}
            
            {aiScanFeedback && (
              <div className="absolute top-4 right-4 w-[500px] max-h-[80%] bg-[#111113]/95 backdrop-blur-md border border-cyan-500/30 rounded-2xl shadow-2xl overflow-hidden z-50 flex flex-col transform transition-all shadow-[0_0_40px_rgba(6,182,212,0.15)]">
                 <div className="flex items-center justify-between p-4 bg-[#09090b] border-b border-cyan-500/20">
                    <h3 className="text-cyan-500 font-bold text-sm tracking-wider uppercase flex items-center gap-2">
                       <i className="ri-shield-check-fill text-lg"></i> AI Security & Complexity Scan
                    </h3>
                    <button onClick={() => setAiScanFeedback(null)} className="text-gray-400 hover:text-white transition-colors">
                       <i className="ri-close-line text-xl"></i>
                    </button>
                 </div>
                 <div className="p-6 overflow-y-auto custom-scrollbar">
                    <div className="prose prose-invert prose-p:text-gray-300 prose-pre:bg-[#18181b] prose-pre:border prose-pre:border-white/5 max-w-none text-sm">
                       <Markdown>{aiScanFeedback}</Markdown>
                    </div>
                 </div>
              </div>
            )}
            
            {/* Multi-Terminal Panel */}
            {terminals.length > 0 && (
               <div className="h-64 border-t border-white/5 flex flex-col bg-[#09090b] shrink-0 w-full relative z-10">
                  <div className="flex bg-[#111113] border-b border-white/5 items-center justify-between">
                     <div className="flex overflow-x-auto scrollbar-hide">
                        {terminals.map((term, index) => (
                           <div 
                              key={term.id} 
                              onClick={() => setActiveTerminalId(term.id)}
                              className={`flex items-center gap-2 px-4 py-2 text-xs font-mono border-r border-white/5 cursor-pointer ${activeTerminalId === term.id ? 'bg-[#18181b] text-[#a3e635] border-t-2 border-t-[#a3e635]' : 'text-gray-400 hover:bg-white/5 hover:text-gray-200 border-t-2 border-t-transparent'}`}
                           >
                              <span>bash {index + 1}</span>
                              <button onClick={(e) => {
                                 e.stopPropagation();
                                 const newTerms = terminals.filter(t => t.id !== term.id);
                                 setTerminals(newTerms);
                                 if (newTerms.length > 0 && activeTerminalId === term.id) {
                                    setActiveTerminalId(newTerms[newTerms.length - 1].id);
                                 } else if (newTerms.length === 0) {
                                    setActiveTerminalId(null);
                                 }
                              }} className="hover:text-red-400 p-1 rounded-sm">
                                 <i className="ri-close-line"></i>
                              </button>
                           </div>
                        ))}
                     </div>
                     <div className="flex items-center px-2">
                        <button onClick={() => {
                           const newId = Date.now();
                           setTerminals(prev => [...prev, { id: newId }]);
                           setActiveTerminalId(newId);
                        }} className="text-gray-400 hover:text-white p-2 transition-colors">
                           <i className="ri-add-line text-lg"></i>
                        </button>
                     </div>
                  </div>
                  <div className="flex-grow overflow-hidden relative">
                     {terminals.map(term => (
                        <div key={term.id} className="absolute inset-0" style={{ opacity: activeTerminalId === term.id ? 1 : 0, pointerEvents: activeTerminalId === term.id ? 'auto' : 'none' }}>
                           {webContainer ? <TerminalComponent webContainer={webContainer} /> : null}
                        </div>
                     ))}
                  </div>
               </div>
            )}
            
          </div>
        </div>

        {(iframeUrl && webContainer) || showExecutionPanel || webLoadingState ? (
          <div className="flex flex-col h-full border-l border-white/5 min-w-96 max-w-lg w-1/3 bg-[#09090b]">
            {webLoadingState && (
               <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-[#111113]">
                  <div className="w-16 h-16 mb-6 border-4 rounded-full border-[#a3e635]/20 border-t-[#a3e635] animate-spin"></div>
                  <h3 className="mb-2 text-xl font-bold text-white tracking-tight">{webLoadingMessage}</h3>
                  
                  <div className="w-full max-w-xs mt-6 bg-[#09090b] rounded-full h-2.5 border border-white/10 overflow-hidden">
                    <div className="bg-[#a3e635] h-2.5 rounded-full transition-all duration-300 ease-out" style={{ width: `${webLoadingProgress}%` }}></div>
                  </div>
                  <p className="mt-2 text-xs font-bold text-[#a3e635] tracking-widest uppercase">{webLoadingProgress}% Complete</p>
               </div>
            )}

            {iframeUrl && webContainer && !webLoadingState && (
              <div className={
                 isPreviewMaximized 
                   ? "fixed inset-0 z-[100] bg-white flex flex-col" 
                   : `flex flex-col ${showExecutionPanel ? 'h-1/2' : 'h-full'}`
              }>
                <div className="address-bar flex items-center bg-[#111113] border-b border-white/5 pr-2">
                  <input
                    type="text"
                    onChange={(e) => setIframeUrl(e.target.value)}
                    value={iframeUrl}
                    className="flex-grow p-3 px-4 text-gray-300 bg-transparent outline-none text-xs font-mono"
                  />
                  <button onClick={() => setIsPreviewMaximized(!isPreviewMaximized)} className="text-[#a3e635]/80 hover:text-[#a3e635] p-2 transition-colors mr-1" title={isPreviewMaximized ? "Restore Preview" : "Maximize Preview"}>
                    <i className={isPreviewMaximized ? "ri-fullscreen-exit-line text-lg" : "ri-fullscreen-line text-lg"}></i>
                  </button>
                  <button onClick={() => { setIframeUrl(null); setIsPreviewMaximized(false); }} className="text-gray-500 hover:text-white p-2 transition-colors" title="Close Preview">
                    <i className="ri-close-line text-lg"></i>
                  </button>
                </div>
                <iframe src={iframeUrl} className="w-full flex-grow bg-white"></iframe>
              </div>
            )}
            
            {showExecutionPanel && (
              <div className={`flex flex-col w-full bg-[#111113] border-white/5 font-mono text-sm ${iframeUrl ? 'h-1/2 border-t' : 'h-full'}`}>
                <div className="flex justify-between items-center p-3 px-4 bg-[#111113] border-b border-white/5">
                  <h3 className="text-gray-300 font-semibold text-xs tracking-wider uppercase">Terminal</h3>
                  <button onClick={() => setShowExecutionPanel(false)} className="text-gray-500 hover:text-white transition-colors">
                    <i className="ri-close-line text-lg"></i>
                  </button>
                </div>
                
                <div className="flex flex-col h-1/2 border-b border-white/5">
                   <div className="p-3 pb-1">
                     <h4 className="text-[#a3e635] text-[10px] tracking-widest uppercase font-bold">Standard Input</h4>
                   </div>
                   <textarea
                     value={customInput}
                     onChange={(e) => setCustomInput(e.target.value)}
                     className="flex-grow w-full bg-[#09090b] text-gray-300 p-3 outline-none resize-none text-xs"
                     placeholder="Enter input here before clicking Run File"
                   />
                </div>
                
                <div className="flex flex-col h-1/2 overflow-auto bg-[#09090b]">
                   <div className="p-3 pb-1 sticky top-0 bg-[#09090b] z-10 border-b border-white/5 mb-2">
                     <h4 className="text-[#a3e635] text-[10px] tracking-widest uppercase font-bold">Execution Output</h4>
                   </div>
                   <pre className="whitespace-pre-wrap p-2 px-4 text-green-400">{executionOutput || "Run a file to see output..."}</pre>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </section>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="relative max-w-full p-6 bg-[#111113] border border-white/10 rounded-2xl w-[400px] shadow-2xl">
            <header className="flex items-center justify-between pb-4 mb-4 border-b border-white/5">
              <h2 className="text-xl font-bold tracking-tight text-white">Select Collaborator</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 transition-colors hover:text-white">
                <i className="text-xl ri-close-line"></i>
              </button>
            </header>
            <div className="flex flex-col gap-2 mb-16 overflow-auto users-list max-h-96">
              {users.map((user) => (
                <div
                  key={user._id}
                  className={`user cursor-pointer rounded-xl transition-all ${
                    selectedUserId.has(user._id)
                      ? "bg-[#a3e635]/10 border border-[#a3e635]/50"
                      : "border border-transparent"
                  } hover:bg-white/5 p-3 flex gap-4 items-center`}
                  onClick={() => handleUserClick(user._id)}
                >
                  <div className="relative flex items-center justify-center w-10 h-10 text-lg font-bold text-[#a3e635] bg-[#a3e635]/10 rounded-full">
                    {user.email[0].toUpperCase()}
                  </div>
                  <h1 className="text-sm font-semibold text-gray-200">{user.email}</h1>
                </div>
              ))}
            </div>
            <button
              onClick={addCollaborators}
              className="w-full py-3 mt-4 text-sm font-bold text-black transition-all bg-[#a3e635] rounded-xl hover:bg-[#bbf7d0] hover:shadow-[0_0_15px_rgba(163,230,53,0.3)]"
            >
              Add Collaborators
            </button>
          </div>
        </div>
      )}

      {/* Custom Prompt Modal for Files/Folders */}
      {promptModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="relative p-6 bg-[#111113] border border-white/10 rounded-2xl w-[400px] shadow-2xl">
            <header className="flex items-center justify-between pb-4 mb-4 border-b border-white/5">
              <h2 className="text-xl font-bold tracking-tight text-white">
                Create New {promptModal.type === 'file' ? 'File' : 'Folder'}
              </h2>
              <button onClick={() => setPromptModal({ ...promptModal, isOpen: false })} className="text-gray-400 transition-colors hover:text-white">
                <i className="text-xl ri-close-line"></i>
              </button>
            </header>
            <form onSubmit={handlePromptSubmit}>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Name {promptModal.parentPath ? <span className="text-gray-500 text-xs">(in {promptModal.parentPath})</span> : ''}
                </label>
                <input
                  type="text"
                  autoFocus
                  value={promptModal.value}
                  onChange={(e) => setPromptModal({ ...promptModal, value: e.target.value })}
                  className="w-full px-4 py-3 bg-[#09090b] border border-white/10 rounded-xl text-white outline-none focus:border-[#a3e635] transition-colors"
                  placeholder={`Enter ${promptModal.type} name...`}
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setPromptModal({ ...promptModal, isOpen: false })}
                  className="px-4 py-2 text-sm font-semibold text-gray-400 transition-colors rounded-xl hover:text-white hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!promptModal.value}
                  className="px-4 py-2 text-sm font-bold text-black transition-all bg-[#a3e635] rounded-xl hover:bg-[#bbf7d0] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Create {promptModal.type === 'file' ? 'File' : 'Folder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="relative p-6 bg-[#111113] border border-white/10 rounded-2xl w-[400px] shadow-2xl text-center">
            <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">
               <i className="ri-error-warning-fill"></i>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white mb-2">Are you sure?</h2>
            <p className="text-gray-400 text-sm mb-6">{confirmModal.message}</p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setConfirmModal({ ...confirmModal, isOpen: false })}
                className="px-6 py-2 text-sm font-semibold text-gray-400 transition-colors rounded-xl hover:text-white hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAction}
                className="px-6 py-2 text-sm font-bold text-white transition-all bg-red-500 rounded-xl hover:bg-red-600 hover:shadow-[0_0_15px_rgba(239,68,68,0.3)]"
              >
                Yes, proceed
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Alert Modal */}
      {alertModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="relative p-6 bg-[#111113] border border-white/10 rounded-2xl w-[400px] shadow-2xl text-center">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl ${alertModal.type === 'success' ? 'bg-[#a3e635]/10 text-[#a3e635]' : 'bg-yellow-500/10 text-yellow-500'}`}>
               <i className={alertModal.type === 'success' ? "ri-check-line" : "ri-information-line"}></i>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white mb-2">{alertModal.type === 'success' ? 'Success!' : 'Information'}</h2>
            <p className="text-gray-400 text-sm mb-6 leading-relaxed">{alertModal.message}</p>
            <div className="flex justify-center">
              <button
                onClick={() => setAlertModal({ ...alertModal, isOpen: false })}
                className="px-8 py-2.5 text-sm font-bold text-black transition-all bg-[#a3e635] rounded-xl hover:bg-[#bbf7d0] hover:shadow-[0_0_15px_rgba(163,230,53,0.3)]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deploy Modal */}
      {isDeploying && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="relative p-8 bg-[#111113] border border-white/10 rounded-2xl w-[450px] shadow-2xl text-center">
            {deployStep < 4 ? (
              <>
                <div className="w-20 h-20 mb-6 border-4 rounded-full border-[#a3e635]/20 border-t-[#a3e635] animate-spin mx-auto"></div>
                <h2 className="text-xl font-bold tracking-tight text-white mb-2">Deploying to Web3...</h2>
                <div className="flex flex-col gap-3 mt-6 text-sm font-mono text-left text-gray-400 bg-[#09090b] p-4 rounded-xl border border-white/5">
                   <div className={`flex items-center gap-2 ${deployStep >= 1 ? 'text-[#a3e635]' : 'opacity-50'}`}>
                      <i className={deployStep > 1 ? "ri-check-line" : "ri-loader-4-line animate-spin"}></i>
                      <span>Compiling WebContainer...</span>
                   </div>
                   <div className={`flex items-center gap-2 ${deployStep >= 2 ? 'text-[#a3e635]' : 'opacity-50'}`}>
                      <i className={deployStep > 2 ? "ri-check-line" : (deployStep === 2 ? "ri-loader-4-line animate-spin" : "ri-time-line")}></i>
                      <span>Uploading to IPFS Nodes...</span>
                   </div>
                   <div className={`flex items-center gap-2 ${deployStep >= 3 ? 'text-[#a3e635]' : 'opacity-50'}`}>
                      <i className={deployStep > 3 ? "ri-check-line" : (deployStep === 3 ? "ri-loader-4-line animate-spin" : "ri-time-line")}></i>
                      <span>Verifying CID...</span>
                   </div>
                </div>
              </>
            ) : (
              <>
                <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl bg-[#a3e635]/10 text-[#a3e635]">
                   <i className="ri-rocket-fill"></i>
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-white mb-2">Deployed Successfully!</h2>
                <p className="text-gray-400 text-sm mb-6">Your project is now live on the decentralized web.</p>
                <div className="bg-[#09090b] p-4 rounded-xl border border-white/10 mb-6 flex items-center justify-between">
                   <p className="font-mono text-[#a3e635] text-xs truncate mr-4 select-all">{deployUrl}</p>
                   <button onClick={() => {navigator.clipboard.writeText(deployUrl); setAlertModal({isOpen: true, type: 'success', message: 'Link copied to clipboard!'})}} className="text-gray-400 hover:text-white">
                      <i className="ri-clipboard-line text-lg"></i>
                   </button>
                </div>
                <button
                  onClick={() => setIsDeploying(false)}
                  className="w-full py-3 text-sm font-bold text-black transition-all bg-[#a3e635] rounded-xl hover:bg-[#bbf7d0] hover:shadow-[0_0_15px_rgba(163,230,53,0.3)]"
                >
                  Return to IDE
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
};

export default Project;