const express = require('express');
const axios = require('axios');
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

// Supported languages configuration
const supportedLanguages = {
  javascript: {
    extension: 'js',
    command: 'node',
    apiEndpoint: 'https://api.jdoodle.com/v1/execute',
    template: 'console.log("Hello, World!");'
  },
  python: {
    extension: 'py',
    command: 'python',
    apiEndpoint: 'https://api.jdoodle.com/v1/execute',
    template: 'print("Hello, World!")'
  },
  java: {
    extension: 'java',
    command: 'java',
    apiEndpoint: 'https://api.jdoodle.com/v1/execute',
    template: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}`
  },
  cpp: {
    extension: 'cpp',
    command: 'g++',
    apiEndpoint: 'https://api.jdoodle.com/v1/execute',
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
    apiEndpoint: 'https://api.jdoodle.com/v1/execute',
    template: `#include <stdio.h>

int main() {
    printf("Hello, World!\\n");
    return 0;
}`
  }
};

// Execute code using Piston API (no credentials required)
async function executeWithPiston(code, language, input = '') {
  try {
    const map = {
      javascript: { language: 'javascript' },
      python: { language: 'python' },
      cpp: { language: 'c++' },
      c: { language: 'c' },
      java: { language: 'java' }
    };
    const mapped = map[language];
    if (!mapped) return null;

    const payload = {
      language: mapped.language,
      version: 'latest',
      files: [{ name: `Main.${supportedLanguages[language].extension}`, content: code }],
      stdin: input || ''
    };
    const response = await axios.post('https://emkc.org/api/v2/piston/execute', payload, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 15000
    });

    const r = response.data || {};
    const run = r.run || {};
    const compile = r.compile || {};
    const outputCombined = [compile.output, run.output].filter(Boolean).join('\n').trim();
    const errorCombined = [compile.stderr, run.stderr].filter(Boolean).join('\n').trim();

    return {
      output: outputCombined || '',
      error: errorCombined || '',
      executionTime: 0,
      memoryUsage: 0
    };
  } catch (error) {
    console.log('Piston execution failed:', error.message);
    return null;
  }
}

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

// Execute code using external API (JDoodle)
async function executeWithAPI(code, language) {
  try {
    if (!process.env.JDOODLE_CLIENT_ID || !process.env.JDOODLE_CLIENT_SECRET) {
      return null;
    }
    const languageConfig = supportedLanguages[language];
    if (!languageConfig) {
      throw new Error('Unsupported language');
    }

    // Map to JDoodle language identifiers
    const jdoodleMap = {
      javascript: { language: 'nodejs', versionIndex: '4' },
      python: { language: 'python3', versionIndex: '4' },
      java: { language: 'java', versionIndex: '4' },
      cpp: { language: 'cpp17', versionIndex: '0' },
      c: { language: 'c', versionIndex: '5' }
    };
    const mapped = jdoodleMap[language];
    if (!mapped) return null;

    const response = await axios.post(languageConfig.apiEndpoint, {
      script: code,
      language: mapped.language,
      versionIndex: mapped.versionIndex,
      clientId: process.env.JDOODLE_CLIENT_ID,
      clientSecret: process.env.JDOODLE_CLIENT_SECRET
    }, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });

    return {
      output: response.data.output,
      error: response.data.error,
      executionTime: response.data.executionTime,
      memoryUsage: response.data.memoryUsage
    };
  } catch (error) {
    console.log('API execution failed, falling back to local execution:', error.message);
    return null;
  }
}

// Execute code locally
function executeLocally(code, language, input = '') {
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

      let command;
      if (language === 'javascript') {
        const hasNode = await isCommandAvailable('node');
        if (!hasNode) {
          resolve({ error: "'node' is not installed on the server. Install Node.js or configure JDoodle API for cloud execution." });
          return;
        }
        command = `node "${filePath}"`;
      } else if (language === 'python') {
        const hasPython = await isCommandAvailable('python');
        const hasPython3 = hasPython ? true : await isCommandAvailable('python3');
        if (!hasPython && !hasPython3) {
          resolve({ error: "'python' is not installed on the server. Install Python or configure JDoodle API for cloud execution." });
          return;
        }
        command = `${hasPython ? 'python' : 'python3'} "${filePath}"`;
      } else if (language === 'java') {
        const className = 'Main';
        const javaFile = path.join(tempDir, `${className}.java`);
        await fs.writeFile(javaFile, code);
        const hasJavac = await isCommandAvailable('javac');
        const hasJava = await isCommandAvailable('java');
        if (!hasJavac || !hasJava) {
          resolve({ error: "'javac'/'java' not installed on the server. Install JDK or configure JDoodle API for cloud execution." });
          return;
        }
        command = `cd "${tempDir}" && javac ${className}.java && java ${className}`;
      } else if (language === 'cpp') {
        const outputFile = path.join(tempDir, 'output');
        const isWindows = process.platform === 'win32';
        let hasCl = false;
        if (isWindows) {
          hasCl = await isCommandAvailable('cl');
        }
        if (hasCl) {
          const cppName = path.basename(filePath);
          command = `cd "${tempDir}" && cl /nologo /EHsc /std:c++17 "${cppName}" /Fe:output.exe && output.exe`;
        } else {
          const hasGpp = await isCommandAvailable('g++');
          const hasClangpp = hasGpp ? true : await isCommandAvailable('clang++');
          if (!hasGpp && !hasClangpp) {
            resolve({ error: "No C++ compiler found. Install Visual Studio Build Tools (cl), MinGW-w64 (g++), or LLVM (clang++) and add to PATH, or configure JDoodle credentials for cloud execution." });
            return;
          }
          const compiler = hasGpp ? 'g++' : 'clang++';
          command = `${compiler} "${filePath}" -o "${outputFile}" && "${outputFile}"`;
        }
      } else if (language === 'c') {
        const outputFile = path.join(tempDir, 'output');
        const isWindows = process.platform === 'win32';
        let hasCl = false;
        if (isWindows) {
          hasCl = await isCommandAvailable('cl');
        }
        if (hasCl) {
          const cName = path.basename(filePath);
          command = `cd "${tempDir}" && cl /nologo /TC "${cName}" /Fe:output.exe && output.exe`;
        } else {
          const hasGcc = await isCommandAvailable('gcc');
          const hasClang = hasGcc ? true : await isCommandAvailable('clang');
          if (!hasGcc && !hasClang) {
            resolve({ error: "No C compiler found. Install Visual Studio Build Tools (cl), MinGW-w64 (gcc) or LLVM (clang) and add to PATH, or configure JDoodle credentials for cloud execution." });
            return;
          }
          const compiler = hasGcc ? 'gcc' : 'clang';
          command = `${compiler} "${filePath}" -o "${outputFile}" && "${outputFile}"`;
        }
      }

      // Create input file if input is provided
      let inputFile = null;
      if (input.trim()) {
        inputFile = path.join(tempDir, 'input.txt');
        await fs.writeFile(inputFile, input);
      }

      // Handle input for different languages
      let execOptions = { timeout: 10000 };
      
      if (input.trim()) {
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
            const runCommand = `${parts[1]} < "${inputFile}"`;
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
        command = `${command} < "${inputFile}"`;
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

// Main execution endpoint
router.post('/', async (req, res) => {
  const { code, language, input = '' } = req.body;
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
    // Try API execution (JDoodle if configured), then Piston, fallback to local
    let result = await executeWithAPI(code, language);
    if (!result) {
      result = await executeWithPiston(code, language, input);
    }
    
    if (!result) {
      result = await executeLocally(code, language, input);
    }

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