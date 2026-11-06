$raw = [Console]::In.ReadToEnd()
if (-not $raw) { exit 0 }

try {
    $hook = $raw | ConvertFrom-Json
} catch {
    exit 0
}

$file = $hook.tool_input.filePath
if (-not $file) { exit 0 }

if ($file -match [regex]::Escape('more-frontend')) {
    $msg = @{
        systemMessage = "Frontend edit: re-check the high-risk guardrails before finalizing: no runtime console.log, no new any, no ad-hoc table/pagination/query logic on enterprise pages, prefer shared table/query patterns, keep browser storage usage out of components, confirm route/page registration for any new page, and follow the sibling-page UX pattern from frontend.instructions.md + Tech-Debt.md."
    } | ConvertTo-Json
    Write-Output $msg

    $baseName = [System.IO.Path]::GetFileName($file)
    if ($baseName -match '(?i)(?:phase|plan)' -and $baseName -match '\.md$') {
        $docMsg = @{
            systemMessage = "Documentation guardrail: if this edit changes a phase-plan markdown file, keep status markers evidence-based and update the story acceptance criteria and completion matrix together in the same edit. Do not mark a criterion as done without implementation evidence; keep story status separate from release sign-off; preserve the project’s requested checkmark style and do not drift between Done / In progress / Not started semantics."
        } | ConvertTo-Json
        Write-Output $docMsg
    }
} elseif ($file -match [regex]::Escape('more-api')) {
    $msg = @{
        systemMessage = "Cross-repo/backend edit: re-check the high-risk guardrails before finalizing: no broad catch Exception, validate DTO/security boundaries, verify Flyway before new tables, do not expose entities over REST, keep controllers thin, and align with the repo copilot instructions + Tech-Debt guardrails."
    } | ConvertTo-Json
    Write-Output $msg

    $baseName = [System.IO.Path]::GetFileName($file)
    if ($baseName -match '(?i)(?:phase|plan)' -and $baseName -match '\.md$') {
        $docMsg = @{
            systemMessage = "Documentation guardrail: if this edit changes a phase-plan markdown file, keep status markers evidence-based and update the story acceptance criteria and completion matrix together in the same edit. Do not mark a criterion as done without implementation evidence; keep story status separate from release sign-off; preserve the project’s requested checkmark style and do not drift between Done / In progress / Not started semantics."
        } | ConvertTo-Json
        Write-Output $docMsg
    }
}

exit 0
