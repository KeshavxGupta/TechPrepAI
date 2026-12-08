# TechPrep AI — Multi-Language Compiler Architecture

```mermaid
flowchart TD
    Client["Client / User Code Workspace"] -->|POST /api/dsa/run| Controller["DSA Controller"]
    Controller --> CompilerService["Compiler Service"]

    subgraph Runtimes["Host Toolchains"]
        CompilerService -->|Node v22| JS["Node.js Engine"]
        CompilerService -->|Python 3.12| PY["Python Engine"]
        CompilerService -->|GCC / G++ 20| CPP["G++ Binary"]
        CompilerService -->|OpenJDK 21| JAVA["Adoptium Java VM"]
    end

    Runtimes --> Harness["Driver Invocator & Stdin Stream"]
    Harness --> Comparator["LeetCode Output Comparator"]
    Comparator --> Response["JSON Status, Runtime, Memory"]
```

## Safety Measures
1. **Process Timeouts**: Each child process is terminated after `6000 ms` (`compilerConfig.timeoutMs`).
2. **Output Limits**: `stdout` and `stderr` are capped at `20,000` characters (`compilerConfig.maxOutputLength`).
3. **Workspace Isolation**: Each run executes in an isolated temporary subfolder inside `os.tmpdir()/techprepai_executions` and is cleaned up after execution.
