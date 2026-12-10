<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Trial exams use isolated `exam_*` tables and capability-checked database functions, with immutable server-side attempt snapshots, so public students never receive answer keys or other attempts.
- Question count is constrained by distinct approved questions, never by the number of question formats, so teachers may reuse formats without duplicating questions.
- Noorani reading uses source-backed items and conservative speech transcription checks, not an automated claim of tajweed assessment.
- Persist curated question-bank source data in project files before importing it, so sandbox resets cannot erase completed curriculum work.

- Curated curriculum imports run only after a server-side administrator check; normalize source answer shapes before storage and preserve existing edited questions on reimport to protect teacher corrections.
