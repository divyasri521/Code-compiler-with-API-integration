const express = require('express');
const mongoose = require('mongoose');
const { exec } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');

const router = express.Router();

// MongoDB Schema for execution logs
const executionLogSchema = new mongoose.Schema({
  code: { type: String, required: true },
  language: { type: String, required: true },
  output: String,
  error: String,
  executionTime: Number,
  memoryUsage: Number,
  timestamp: { type: Date, default: Date.now },
  ip: String,
  userAgent: String
});

const ExecutionLog = mongoose.models.ExecutionLog || mongoose.model('ExecutionLog', executionLogSchema);

// Supported languages configuration (local-only)
const supportedLanguages = {
  javascript: {
    extension: 'js',
    command: 'node',
    template: 'console.log("Hello, World!");'
  },
  python: {
    extension: 'py',
    command: 'python',
    template: 'print("Hello, World!")'
  },
  java: {
    extension: 'java',
    command: 'java',
    template: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}`
  },
  cpp: {
    extension: 'cpp',
    command: 'g++',
    template: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    return 0;
}`
  },
  c: {
    extension: 'c',
    command: 'gcc',
    template: `#include <stdio.h>

int main() {
    printf("Hello, World!\\n");
    return 0;
}`
  }
};

// Get supported languages
router.get('/languages', (req, res) => {
  res.json({
    languages: Object.keys(supportedLanguages),
    details: supportedLanguages
  });
});

// Helper: detect if a command exists on this host
function isCommandAvailable(command) {
  return new Promise((resolve) => {
    const checkCmd = process.platform === 'win32' ? `where ${command}` : `which ${command}`;
    exec(checkCmd, { windowsHide: true }, (error) => {
      resolve(!error);
    });
  });
}

function quoteIfNeeded(p) {
  if (!p) return p;
  return p.includes(' ') ? `"${p}"` : p;
}

// Execute code locally with optional version/runtime/compiler selection
function executeLocally(code, language, input = '', options = {}) {
  return new Promise(async (resolve) => {
    const startTime = Date.now();
    const languageConfig = supportedLanguages[language];
    
    if (!languageConfig) {
      resolve({ error: 'Unsupported language' });
      return;
    }

    try {
      // Create temporary file
      const tempDir = os.tmpdir();
      const fileName = `code_${Date.now()}.${languageConfig.extension}`;
      const filePath = path.join(tempDir, fileName);
      
      await fs.writeFile(filePath, code);

      const {
        version,
        runtimePath,
        javaHome,
        compiler,
        compilerFlags = '',
        args = ''
      } = options || {};

      let command;
      if (language === 'javascript') {
        const commandBase = runtimePath ? quoteIfNeeded(runtimePath) : 'node';
        const hasNode = await isCommandAvailable(commandBase);
        if (!hasNode) {
          resolve({ error: "'node' is not installed on the server. Install Node.js to run JavaScript locally." });
          return;
        }
        command = `${commandBase} ${quoteIfNeeded(filePath)} ${args}`.trim();
      } else if (language === 'python') {
        let pythonCmd = runtimePath ? quoteIfNeeded(runtimePath) : '';
        if (!pythonCmd && version && process.platform === 'win32') {
          const hasPy = await isCommandAvailable('py');
          if (hasPy) {
            pythonCmd = `py -${version}`;
          }
        }
        const hasPython = pythonCmd ? await isCommandAvailable(pythonCmd.split(' ')[0]) : await isCommandAvailable('python');
        const hasPython3 = hasPython ? true : await isCommandAvailable('python3');
        if (!hasPython && !hasPython3) {
          resolve({ error: "'python' is not installed on the server. Install Python to run Python locally." });
          return;
        }
        const base = pythonCmd || (hasPython ? 'python' : 'python3');
        command = `${base} ${quoteIfNeeded(filePath)} ${args}`.trim();
      } else if (language === 'java') {
        const className = 'Main';
        const javaFile = path.join(tempDir, `${className}.java`);
        await fs.writeFile(javaFile, code);
        const binPath = javaHome ? path.join(javaHome, 'bin') : null;
        const javacCmd = quoteIfNeeded(binPath ? path.join(binPath, 'javac') : 'javac');
        const javaCmd = quoteIfNeeded(binPath ? path.join(binPath, 'java') : 'java');
        const hasJavac = await isCommandAvailable(javacCmd);
        const hasJava = await isCommandAvailable(javaCmd);
        if (!hasJavac || !hasJava) {
          resolve({ error: "'javac'/'java' not installed. Install a JDK to run Java locally." });
          return;
        }
        const javacFlags = compilerFlags ? ` ${compilerFlags}` : '';
        command = `cd ${quoteIfNeeded(tempDir)} && ${javacCmd}${javacFlags} ${className}.java && ${javaCmd} ${className} ${args}`.trim();
      } else if (language === 'cpp') {
        const outputFile = path.join(tempDir, 'output');
        const isWindows = process.platform === 'win32';
        let hasCl = false;
        if (isWindows) {
          hasCl = await isCommandAvailable('cl');
        }
        if (hasCl && (!compiler || compiler === 'cl')) {
          const cppName = path.basename(filePath);
          command = `cd ${quoteIfNeeded(tempDir)} && cl /nologo /EHsc /std:c++17 ${compilerFlags} ${quoteIfNeeded(cppName)} /Fe:output.exe && output.exe ${args}`.trim();
        } else {
          const preferred = compiler === 'gcc' ? 'g++' : compiler === 'clang' ? 'clang++' : null;
          const hasPreferred = preferred ? await isCommandAvailable(preferred) : false;
          const hasGpp = hasPreferred ? true : await isCommandAvailable('g++');
          const hasClangpp = hasGpp ? true : await isCommandAvailable('clang++');
          if (!hasGpp && !hasClangpp) {
            resolve({ error: "No C++ compiler found. Install Visual Studio Build Tools (cl), MinGW-w64 (g++), or LLVM (clang++) and add to PATH." });
            return;
          }
          const cxx = preferred && hasPreferred ? preferred : hasGpp ? 'g++' : 'clang++';
          command = `${cxx} ${compilerFlags} ${quoteIfNeeded(filePath)} -o ${quoteIfNeeded(outputFile)} && ${quoteIfNeeded(outputFile)} ${args}`.trim();
        }
      } else if (language === 'c') {
        const outputFile = path.join(tempDir, 'output');
        const isWindows = process.platform === 'win32';
        let hasCl = false;
        if (isWindows) {
          hasCl = await isCommandAvailable('cl');
        }
        if (hasCl && (!compiler || compiler === 'cl')) {
          const cName = path.basename(filePath);
          command = `cd ${quoteIfNeeded(tempDir)} && cl /nologo /TC ${compilerFlags} ${quoteIfNeeded(cName)} /Fe:output.exe && output.exe ${args}`.trim();
        } else {
          const preferred = compiler === 'gcc' ? 'gcc' : compiler === 'clang' ? 'clang' : null;
          const hasPreferred = preferred ? await isCommandAvailable(preferred) : false;
          const hasGcc = hasPreferred ? true : await isCommandAvailable('gcc');
          const hasClang = hasGcc ? true : await isCommandAvailable('clang');
          if (!hasGcc && !hasClang) {
            resolve({ error: "No C compiler found. Install Visual Studio Build Tools (cl), MinGW-w64 (gcc) or LLVM (clang) and add to PATH." });
            return;
          }
          const cc = preferred && hasPreferred ? preferred : hasGcc ? 'gcc' : 'clang';
          command = `${cc} ${compilerFlags} ${quoteIfNeeded(filePath)} -o ${quoteIfNeeded(outputFile)} && ${quoteIfNeeded(outputFile)} ${args}`.trim();
        }
      }

      // Create input file if input is provided
      let inputFile = null;
      if ((input || '').trim()) {
        inputFile = path.join(tempDir, 'input.txt');
        await fs.writeFile(inputFile, input);
      }

      // Handle input for different languages
      let execOptions = { timeout: 20000 };
      
      if ((input || '').trim()) {
        const parts = command.split(' && ');
        if (parts.length === 2) {
          // Compile then run with redirection (for C/C++/Java)
          exec(parts[0], execOptions, async (compileError, compileStdout, compileStderr) => {
            if (compileError) {
              resolve({
                output: '',
                error: compileStderr || compileError.message,
                executionTime: Date.now() - startTime,
                memoryUsage: process.memoryUsage().heapUsed
              });
              return;
            }
            const runCommand = `${parts[1]} < ${quoteIfNeeded(inputFile)}`;
            exec(runCommand, execOptions, async (runError, runStdout, runStderr) => {
              const executionTime = Date.now() - startTime;
              try {
                if (language === 'java') {
                  await fs.unlink(path.join(tempDir, 'Main.java'));
                  await fs.unlink(path.join(tempDir, 'Main.class'));
                } else if (['cpp', 'c'].includes(language)) {
                  await fs.unlink(path.join(tempDir, 'output'));
                } else {
                  await fs.unlink(filePath);
                }
                if (inputFile) await fs.unlink(inputFile);
              } catch (cleanupError) {
                console.log('Cleanup error:', cleanupError.message);
              }
              resolve({
                output: runStdout,
                error: runStderr || (runError ? runError.message : null),
                executionTime,
                memoryUsage: process.memoryUsage().heapUsed
              });
            });
          });
          return;
        }
        // Single command (JS/Python) with input redirection
        command = `${command} < ${quoteIfNeeded(inputFile)}`;
      }

      exec(command, execOptions, async (error, stdout, stderr) => {
        const executionTime = Date.now() - startTime;
        
        // Clean up temporary files
        try {
          if (language === 'java') {
            await fs.unlink(path.join(tempDir, 'Main.java'));
            await fs.unlink(path.join(tempDir, 'Main.class'));
          } else if (['cpp', 'c'].includes(language)) {
            await fs.unlink(path.join(tempDir, 'output'));
          } else {
            await fs.unlink(filePath);
          }
          if (inputFile) {
            await fs.unlink(inputFile);
          }
        } catch (cleanupError) {
          console.log('Cleanup error:', cleanupError.message);
        }

        resolve({
          output: stdout,
          error: stderr || (error ? error.message : null),
          executionTime,
          memoryUsage: process.memoryUsage().heapUsed
        });
      });
    } catch (error) {
      resolve({ error: error.message });
    }
  });
}

// Main execution endpoint (local-only)
router.post('/', async (req, res) => {
  const { code, language, input = '', version, runtimePath, javaHome, compiler, compilerFlags, args } = req.body;
  const startTime = Date.now();

  if (!code || !language) {
    return res.status(400).json({ 
      error: 'Code and language are required' 
    });
  }

  if (!supportedLanguages[language]) {
    return res.status(400).json({ 
      error: `Unsupported language. Supported languages: ${Object.keys(supportedLanguages).join(', ')}` 
    });
  }

  try {
    // Local-only execution
    const result = await executeLocally(code, language, input, { version, runtimePath, javaHome, compiler, compilerFlags, args });

    // Log execution to MongoDB
    if (mongoose.connection.readyState === 1) {
      try {
        await ExecutionLog.create({
          code,
          language,
          output: result.output || '',
          error: result.error || '',
          executionTime: result.executionTime || (Date.now() - startTime),
          memoryUsage: result.memoryUsage || 0,
          ip: req.ip,
          userAgent: req.get('User-Agent')
        });
      } catch (dbError) {
        console.error('Database logging error:', dbError.message);
      }
    }

    res.json({
      success: true,
      output: result.output || '',
      error: result.error || '',
      executionTime: result.executionTime || (Date.now() - startTime),
      memoryUsage: result.memoryUsage || 0,
      language,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Execution error:', error);
    res.status(500).json({
      success: false,
      error: 'Execution failed',
      message: error.message
    });
  }
});

module.exports = router;
