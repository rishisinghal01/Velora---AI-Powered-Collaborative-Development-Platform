import React, { useEffect, useRef } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

const TerminalComponent = ({ webContainer }) => {
  const terminalRef = useRef(null);
  const xtermRef = useRef(null);

  useEffect(() => {
    if (!terminalRef.current || !webContainer) return;

    const term = new Terminal({
      theme: {
        background: '#09090b',
        foreground: '#e5e7eb',
        cursor: '#a3e635'
      },
      cursorBlink: true,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
      fontSize: 13,
      padding: 12
    });
    
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    
    term.open(terminalRef.current);
    fitAddon.fit();
    xtermRef.current = term;

    let shellProcess = null;

    const startShell = async () => {
      try {
        shellProcess = await webContainer.spawn('jsh', {
          terminal: {
            cols: term.cols,
            rows: term.rows,
          },
        });

        shellProcess.output.pipeTo(
          new WritableStream({
            write(data) {
              term.write(data);
            },
          })
        );

        const inputWriter = shellProcess.input.getWriter();
        term.onData((data) => {
          inputWriter.write(data);
        });
      } catch (err) {
        console.error("Failed to start terminal shell", err);
        term.write("\r\nFailed to start terminal shell.\r\n");
      }
    };

    startShell();

    const handleResize = () => {
      fitAddon.fit();
      if (shellProcess) {
        shellProcess.resize({
          cols: term.cols,
          rows: term.rows,
        });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (shellProcess) shellProcess.kill();
      term.dispose();
    };
  }, [webContainer]);

  return <div ref={terminalRef} className="w-full h-full overflow-hidden p-2" />;
};

export default TerminalComponent;
