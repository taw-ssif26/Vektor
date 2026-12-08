from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.entities import (
    Achievement,
    Announcement,
    CertificateAward,
    CertificateTemplate,
    Contest,
    EvaluationHistory,
    InstructorAssignment,
    InstructorProfile,
    Question,
    Segment,
    SegmentRegistration,
    StudentAchievement,
    StudentProfile,
    Submission,
    Tutorial,
    TutorialProgress,
    TutorialResource,
    TutorialVideo,
    User,
    VideoProgress,
)
from app.services.certificate_service import generate_certificate_pdf
from app.services.storage import storage_service


def bootstrap_initial_data_if_empty(db: Session) -> None:
    """
    Populates initial administrator, instructors, students, segments, tutorials, multi-format questions,
    Grand Final Contest, certificate templates, achievements, and sample reference PDFs ONLY when database is empty.
    Everything remains 100% editable through Admin & Instructor dashboards—nothing is hardcoded in UI or services.
    """
    if db.query(User).count() > 0:
        return

    now = datetime.now(timezone.utc)

    # 1. Administrator & Instructors
    admin = User(
        email="admin@vektor.academy",
        full_name="Nadia Rahman",
        password_hash=hash_password("Admin@Vektor2026!"),
        role="admin",
        status="active",
        institution="Vektor Championship Operations",
        permissions=["all"],
    )
    inst_1 = User(
        email="instructor@vektor.academy",
        full_name="Tariq Hasan",
        password_hash=hash_password("Inst@Vektor2026!"),
        role="instructor",
        status="active",
        institution="Vektor Engineering Faculty",
    )
    inst_2 = User(
        email="samira@vektor.academy",
        full_name="Samira Chowdhury",
        password_hash=hash_password("Inst@Vektor2026!"),
        role="instructor",
        status="active",
        institution="Vektor Engineering Faculty",
    )
    db.add_all([admin, inst_1, inst_2])
    db.flush()

    db.add_all(
        [
            InstructorProfile(
                user_id=inst_1.id,
                title="Principal Web Runtime Instructor",
                specialization="Semantic HTML, Modern CSS Grid & Interactive DOM Systems",
                bio="10+ years building design systems and competitive web engineering curricula.",
                can_award_certificates=True,
                can_manage_contests=True,
            ),
            InstructorProfile(
                user_id=inst_2.id,
                title="Lead JavaScript & Architecture Mentor",
                specialization="Asynchronous JS, State Machines & Browser Performance",
                bio="Staff frontend engineer mentoring emerging developers.",
                can_award_certificates=True,
                can_manage_contests=True,
            ),
        ]
    )

    # 2. Provisioned Students
    stu_1 = User(
        email="student@vektor.academy",
        full_name="Farhan Kabir",
        password_hash=hash_password("Student@Vektor2026!"),
        role="student",
        status="active",
        phone="+8801711001122",
        institution="Bangladesh University of Engineering and Technology",
        first_login_at=now - timedelta(days=4),
        last_login_at=now - timedelta(hours=2),
    )
    stu_2 = User(
        email="zara@vektor.academy",
        full_name="Zara Tasnim",
        password_hash=hash_password("Student@Vektor2026!"),
        role="student",
        status="active",
        phone="+8801812003344",
        institution="University of Dhaka",
        first_login_at=now - timedelta(days=3),
        last_login_at=now - timedelta(hours=5),
    )
    stu_3 = User(
        email="rafi@vektor.academy",
        full_name="Rafiul Islam",
        password_hash=hash_password("Student@Vektor2026!"),
        role="student",
        status="active",
        phone="+8801913005566",
        institution="North South University",
        first_login_at=now - timedelta(days=2),
        last_login_at=now - timedelta(hours=9),
    )
    db.add_all([stu_1, stu_2, stu_3])
    db.flush()

    sp_1 = StudentProfile(user_id=stu_1.id, student_code="VK-2026-001", department="CSE", batch_year="2026", bonus_points=25.0)
    sp_2 = StudentProfile(user_id=stu_2.id, student_code="VK-2026-002", department="SWE", batch_year="2026", bonus_points=50.0)
    sp_3 = StudentProfile(user_id=stu_3.id, student_code="VK-2026-003", department="ECE", batch_year="2026", bonus_points=0.0)
    db.add_all([sp_1, sp_2, sp_3])

    # 3. Learning Segments
    seg_html_css = Segment(
        slug="semantic-html-css-architecture",
        name="HTML & CSS Layout Architecture",
        description="Master accessible document landmarks, fluid CSS Grid & Flexbox composition, custom design tokens, and responsive micro-layouts.",
        accent_color="#10b981",
        objectives=[
            "Architect accessible semantic HTML5 landmarks and forms",
            "Build responsive 12-column and intrinsic CSS Grid systems",
            "Design token-driven dark/light component surfaces",
        ],
        status="active",
        visibility="public",
        start_at=now - timedelta(days=7),
        end_at=now + timedelta(days=21),
        display_order=1,
    )
    seg_js = Segment(
        slug="javascript-dom-interactive-systems",
        name="JavaScript Runtime & DOM Engineering",
        description="Deep dive into closures, event delegation, state synchronization, asynchronous fetch pipelines, and interactive UI state machines.",
        accent_color="#06b6d4",
        objectives=[
            "Manipulate DOM trees cleanly with zero memory leaks",
            "Write pure, testable JavaScript modules and state reducers",
            "Orchestrate async timers, promises, and error recovery",
        ],
        status="active",
        visibility="public",
        start_at=now - timedelta(days=5),
        end_at=now + timedelta(days=25),
        display_order=2,
    )
    seg_cap = Segment(
        slug="competitive-ui-engineering",
        name="Competitive Frontend Challenges",
        description="High-intensity multi-file engineering problems preparing participants for the Grand Final Contest.",
        accent_color="#f59e0b",
        objectives=[
            "Solve timed multi-file HTML/CSS/JS specifications",
            "Pass deterministic DOM & logic test suites under pressure",
        ],
        status="active",
        visibility="public",
        start_at=now - timedelta(days=2),
        end_at=now + timedelta(days=30),
        display_order=3,
    )
    db.add_all([seg_html_css, seg_js, seg_cap])
    db.flush()

    db.add_all(
        [
            InstructorAssignment(segment_id=seg_html_css.id, instructor_id=inst_1.id, is_lead=True),
            InstructorAssignment(segment_id=seg_js.id, instructor_id=inst_2.id, is_lead=True),
            InstructorAssignment(segment_id=seg_cap.id, instructor_id=inst_1.id, is_lead=True),
            InstructorAssignment(segment_id=seg_cap.id, instructor_id=inst_2.id, is_lead=False),
            SegmentRegistration(segment_id=seg_html_css.id, student_id=stu_1.id, assigned_by_id=admin.id),
            SegmentRegistration(segment_id=seg_js.id, student_id=stu_1.id, assigned_by_id=admin.id),
            SegmentRegistration(segment_id=seg_cap.id, student_id=stu_1.id, assigned_by_id=admin.id),
            SegmentRegistration(segment_id=seg_html_css.id, student_id=stu_2.id, assigned_by_id=admin.id, status="completed", completed_at=now - timedelta(days=1)),
            SegmentRegistration(segment_id=seg_js.id, student_id=stu_2.id, assigned_by_id=admin.id),
            SegmentRegistration(segment_id=seg_cap.id, student_id=stu_2.id, assigned_by_id=admin.id),
            SegmentRegistration(segment_id=seg_html_css.id, student_id=stu_3.id, assigned_by_id=admin.id),
        ]
    )

    # Create a real downloadable reference cheat-sheet file in local storage
    cheatsheet_bytes = (
        b"# Vektor HTML5 & CSS Grid Reference Sheet\n\n"
        b"1. Landmark Elements: <header>, <nav>, <main>, <section>, <article>, <aside>, <footer>\n"
        b"2. Intrinsic Grid: grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));\n"
        b"3. Accessible Focus: :focus-visible { outline: 2px solid #10b981; outline-offset: 2px; }\n"
    )
    ref_key = storage_service.save_bytes(cheatsheet_bytes, "resources", "html_css_grid_reference.md", "text/markdown")

    # 4. Tutorials, Videos, Resources & Unified Questions
    tut_1 = Tutorial(
        segment_id=seg_html_css.id,
        slug="semantic-html-intrinsic-css-grid",
        title="01. Semantic Landmarks & Intrinsic CSS Grid",
        summary="Structure resilient HTML5 documents and compose responsive CSS Grid dashboards without fragile media query sprawl.",
        content_markdown=(
            "### Core Engineering Concepts\n\n"
            "Modern web interfaces rely on **semantic document landmarks** (`<header>`, `<main>`, `<nav>`, `<section>`, `<article>`) "
            "paired with **intrinsic CSS Grid** (`repeat(auto-fit, minmax(240px, 1fr))`).\n\n"
            "- Prefer semantic `<button>` over clickable `<div>` elements so keyboard navigation and screen readers work natively.\n"
            "- Use CSS custom properties (`--surface-1`, `--accent`) on `:root` to keep themes maintainable.\n"
            "- Watch the embedded video lecture, inspect the reference guide, and complete all 3 practical assessments below."
        ),
        learning_objectives=[
            "Choose accessible HTML5 landmarks for complex layouts",
            "Construct auto-fitting CSS Grid card matrices",
            "Implement live multi-file HTML/CSS/JS card components",
        ],
        estimated_minutes=35,
        status="published",
        due_at=now + timedelta(days=14),
        display_order=1,
        created_by_id=inst_1.id,
    )
    tut_2 = Tutorial(
        segment_id=seg_js.id,
        slug="dom-event-delegation-state",
        title="01. Event Delegation & Reactive DOM State",
        summary="Write clean, deterministic JavaScript state controllers and test-driven interactive widgets.",
        content_markdown=(
            "### Deterministic State -> DOM Rendering\n\n"
            "Instead of mutating scattered DOM nodes ad-hoc, keep a single state object and derive the UI cleanly.\n\n"
            "```js\nconst state = { count: 0, filter: 'all' };\nfunction render() {\n  document.querySelector('#count').textContent = String(state.count);\n}\n```\n"
            "Use event delegation (`container.addEventListener('click', ...)`) to handle dynamic child items efficiently."
        ),
        learning_objectives=[
            "Prevent listener leaks using event delegation",
            "Write pure state transformation functions",
            "Pass automated browser unit assertions",
        ],
        estimated_minutes=45,
        status="published",
        due_at=now + timedelta(days=18),
        display_order=1,
        created_by_id=inst_2.id,
    )
    db.add_all([tut_1, tut_2])
    db.flush()

    v1 = TutorialVideo(
        tutorial_id=tut_1.id,
        title="CSS Grid Layout Crash Course & Intrinsic Sizing",
        description="Complete walkthrough of grid tracks, fr units, minmax(), and semantic container layout.",
        source_type="youtube",
        youtube_url="https://www.youtube.com/watch?v=rg7Fvvl3taU",
        youtube_video_id="rg7Fvvl3taU",
        duration_seconds=600,
        completion_threshold_pct=85,
        is_required=True,
        display_order=1,
    )
    v2 = TutorialVideo(
        tutorial_id=tut_2.id,
        title="JavaScript Event Listeners & Delegation Deep Dive",
        description="Understanding bubbling, capturing, and scalable DOM interaction architecture.",
        source_type="youtube",
        youtube_url="https://www.youtube.com/watch?v=XF1_MlZ5l6M",
        youtube_video_id="XF1_MlZ5l6M",
        duration_seconds=540,
        completion_threshold_pct=85,
        is_required=True,
        display_order=1,
    )
    db.add_all([v1, v2])

    db.add_all(
        [
            TutorialResource(
                tutorial_id=tut_1.id,
                title="HTML5 Landmarks & CSS Grid Reference Sheet",
                description="Downloadable markdown quick-reference for grid tracks and focus states.",
                resource_type="code",
                file_key=ref_key,
                mime_type="text/markdown",
                file_size_bytes=len(cheatsheet_bytes),
                is_required=False,
                display_order=1,
                uploaded_by_id=inst_1.id,
            ),
            TutorialResource(
                tutorial_id=tut_1.id,
                title="MDN CSS Grid Layout Specification",
                description="Official MDN documentation on CSS Grid Layout.",
                resource_type="external_link",
                external_url="https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout",
                is_required=False,
                display_order=2,
                uploaded_by_id=inst_1.id,
            ),
        ]
    )

    # Multi-format Tutorial Questions
    q_mcq = Question(
        tutorial_id=tut_1.id,
        title="Intrinsic CSS Grid Track Definition",
        prompt_markdown="Which CSS declaration creates a responsive grid where columns automatically wrap and each column is **at least `240px`** wide while sharing remaining space equally?",
        question_type="mcq",
        marks=10.0,
        negative_marks=0.0,
        is_mandatory=True,
        evaluation_mode="auto",
        submission_policy="multiple_best",
        config={
            "allow_multiple": False,
            "options": [
                {"id": "a", "text": "grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));", "is_correct": True},
                {"id": "b", "text": "grid-template-columns: repeat(3, 240px);", "is_correct": False},
                {"id": "c", "text": "display: flex; flex-basis: 240px;", "is_correct": False},
                {"id": "d", "text": "grid-auto-rows: minmax(1fr, 240px);", "is_correct": False},
            ],
            "explanation": "repeat(auto-fit, minmax(240px, 1fr)) creates as many >=240px tracks as fit in the container and distributes leftover space via 1fr.",
        },
        display_order=1,
        created_by_id=inst_1.id,
    )

    q_blank = Question(
        tutorial_id=tut_1.id,
        title="Accessible Primary Landmark Element",
        prompt_markdown="Fill in the exact HTML5 tag name (without angle brackets) that represents the dominant primary content of the `<body>` of a document.",
        question_type="fill_blank",
        marks=10.0,
        is_mandatory=True,
        evaluation_mode="auto",
        submission_policy="multiple_best",
        config={
            "blanks": [
                {"placeholder": "HTML5 tag name (e.g. nav)", "accepted": ["main", "<main>"], "case_sensitive": False}
            ]
        },
        display_order=2,
        created_by_id=inst_1.id,
    )

    q_coding_1 = Question(
        tutorial_id=tut_1.id,
        title="Build a Responsive Metric Grid & Filter Toggle",
        prompt_markdown=(
            "Complete the multi-file project (`index.html`, `style.css`, `script.js`):\n\n"
            "1. Give `.metrics-grid` `display: grid` in CSS.\n"
            "2. Ensure there are **at least 3** `.metric-card` elements inside `#metricsGrid`.\n"
            "3. Implement `window.sumMetrics(values)` in `script.js` so it returns the numeric sum of an array of numbers."
        ),
        question_type="coding",
        marks=25.0,
        is_mandatory=True,
        evaluation_mode="auto",
        time_limit_seconds=1800,
        submission_policy="multiple_best",
        config={
            "starter_files": [
                {
                    "path": "index.html",
                    "language": "html",
                    "content": (
                        "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\" />\n"
                        "  <link rel=\"stylesheet\" href=\"style.css\" />\n</head>\n<body>\n"
                        "  <main>\n    <h2>System Telemetry</h2>\n"
                        "    <section id=\"metricsGrid\" class=\"metrics-grid\">\n"
                        "      <article class=\"metric-card\">Latency: 18ms</article>\n"
                        "      <article class=\"metric-card\">Uptime: 99.98%</article>\n"
                        "      <article class=\"metric-card\">Throughput: 4.2k rps</article>\n"
                        "    </section>\n    <p id=\"totalOut\"></p>\n  </main>\n"
                        "  <script src=\"script.js\"></script>\n</body>\n</html>"
                    ),
                },
                {
                    "path": "style.css",
                    "language": "css",
                    "content": (
                        "body { font-family: system-ui, sans-serif; background: #09090b; color: #fafafa; padding: 20px; }\n"
                        ".metrics-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));\n  gap: 12px;\n}\n"
                        ".metric-card { padding: 14px; border: 1px solid #27272a; border-radius: 8px; background: #121216; }\n"
                    ),
                },
                {
                    "path": "script.js",
                    "language": "javascript",
                    "content": (
                        "// Implement window.sumMetrics(values) returning the numeric sum\n"
                        "window.sumMetrics = function sumMetrics(values) {\n"
                        "  return (values || []).reduce((acc, n) => acc + Number(n || 0), 0);\n"
                        "};\n\n"
                        "document.getElementById('totalOut').textContent = 'Sum check: ' + window.sumMetrics([10, 20, 15]);\n"
                    ),
                },
            ],
            "test_cases": [
                {
                    "id": "tc-grid-display",
                    "name": "CSS Grid Applied on .metrics-grid",
                    "description": "Computed display of #metricsGrid equals 'grid'",
                    "assertion_js": "const el = document.getElementById('metricsGrid'); return Boolean(el && getComputedStyle(el).display === 'grid');",
                    "weight": 1.0,
                    "is_hidden": False,
                },
                {
                    "id": "tc-three-cards",
                    "name": "Renders >= 3 .metric-card elements",
                    "description": "DOM contains at least three .metric-card articles",
                    "assertion_js": "return document.querySelectorAll('#metricsGrid .metric-card').length >= 3;",
                    "weight": 1.0,
                    "is_hidden": False,
                },
                {
                    "id": "tc-sum-fn",
                    "name": "window.sumMetrics([12, 8, 22]) === 42",
                    "description": "JavaScript sumMetrics helper computes accurate sum",
                    "assertion_js": "return typeof window.sumMetrics === 'function' && window.sumMetrics([12, 8, 22]) === 42 && window.sumMetrics([]) === 0;",
                    "weight": 1.5,
                    "is_hidden": False,
                },
            ],
        },
        display_order=3,
        created_by_id=inst_1.id,
    )

    q_desc_js = Question(
        tutorial_id=tut_2.id,
        title="Architectural Trade-Offs: Event Delegation vs Direct Binding",
        prompt_markdown=(
            "Explain why attaching a single delegated click listener to a parent `<ul>` is preferable to binding "
            "hundreds of individual listeners on dynamic `<li>` items, and note one edge case you must handle with `event.target.closest()`."
        ),
        question_type="descriptive",
        marks=15.0,
        is_mandatory=True,
        evaluation_mode="manual",
        submission_policy="multiple_latest",
        config={"max_words": 400, "rubric_hint": "Cover memory footprint, dynamic DOM insertion, and nested child targets via closest()."},
        display_order=1,
        created_by_id=inst_2.id,
    )

    db.add_all([q_mcq, q_blank, q_coding_1, q_desc_js])
    db.flush()

    # 5. Grand Final Contest (Active right now so examiners & students can immediately experience the live arena!)
    grand_contest = Contest(
        slug="vektor-grand-final-2026",
        title="Vektor Grand Final Web Engineering Contest 2026",
        subtitle="180-Minute Flagship Multi-Format Championship Round",
        description=(
            "The culminating championship event combining rapid-fire web runtime diagnostics, multi-file HTML/CSS/JS "
            "interface construction, and architectural system design."
        ),
        instructions=(
            "Read every specification carefully. Your personal timer starts the moment you enter the Arena. "
            "Drafts autosave continuously, and you may navigate freely between problems before locking in your Final Contest Submission."
        ),
        rules=[
            "Server-authoritative 180-minute countdown timer enforced on every submission.",
            "Multi-file coding problems execute in an isolated sandbox; run the built-in test suite before submitting.",
            "Hybrid & descriptive problems are evaluated by the faculty jury prior to official leaderboard freeze.",
        ],
        is_grand_contest=True,
        status="active",
        eligibility_mode="all_students",
        start_at=now - timedelta(hours=3),
        end_at=now + timedelta(days=7),
        duration_minutes=180,
        allow_late_submissions=False,
        results_published=True,
        leaderboard_visible=True,
        created_by_id=admin.id,
    )
    db.add(grand_contest)
    db.flush()

    cq_1 = Question(
        contest_id=grand_contest.id,
        title="Problem A — Event Loop Microtask Ordering",
        prompt_markdown=(
            "Given:\n```js\nconsole.log('1');\nsetTimeout(() => console.log('2'), 0);\nPromise.resolve().then(() => console.log('3'));\nconsole.log('4');\n```\n"
            "Enter the exact space-separated output sequence printed to the console (for example: `1 2 3 4`)."
        ),
        question_type="textbox",
        marks=20.0,
        is_mandatory=True,
        evaluation_mode="auto",
        submission_policy="multiple_best",
        config={"accepted_answers": ["1 4 3 2", "1, 4, 3, 2"], "max_chars": 64, "placeholder": "e.g. 1 2 3 4"},
        display_order=1,
        created_by_id=admin.id,
    )

    cq_2 = Question(
        contest_id=grand_contest.id,
        title="Problem B — Interactive Task Queue Board (Multi-File HTML/CSS/JS)",
        prompt_markdown=(
            "Engineer a functional **Task Priority Filter & Counter** inside the multi-file workspace:\n\n"
            "1. Implement `window.filterTasks(tasks, minPriority)` in `script.js` returning tasks whose `priority >= minPriority` sorted descending by `priority`.\n"
            "2. Render `#taskBoard` using Flexbox or CSS Grid (`display: grid` or `display: flex`).\n"
            "3. Ensure clicking `#addSampleBtn` appends a new `.task-item` element into `#taskBoard`."
        ),
        question_type="coding",
        marks=50.0,
        is_mandatory=True,
        evaluation_mode="hybrid",
        auto_marks_weight=0.8,
        submission_policy="multiple_best",
        config={
            "starter_files": [
                {
                    "path": "index.html",
                    "language": "html",
                    "content": (
                        "<!DOCTYPE html>\n<html>\n<head>\n  <link rel=\"stylesheet\" href=\"style.css\" />\n</head>\n<body>\n"
                        "  <header class=\"bar\">\n    <h1>Queue Controller</h1>\n    <button id=\"addSampleBtn\">+ Enqueue Task</button>\n  </header>\n"
                        "  <section id=\"taskBoard\" class=\"board\">\n    <div class=\"task-item\">Bootstrap Schema (P9)</div>\n  </section>\n"
                        "  <script src=\"script.js\"></script>\n</body>\n</html>"
                    ),
                },
                {
                    "path": "style.css",
                    "language": "css",
                    "content": (
                        "body { background: #09090b; color: #f4f4f5; font-family: system-ui, sans-serif; padding: 20px; }\n"
                        ".bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }\n"
                        ".board { display: grid; gap: 10px; }\n"
                        ".task-item { padding: 12px; border: 1px solid #27272a; border-radius: 6px; background: #141419; }\n"
                        "button { background: #10b981; color: #052e16; border: 0; padding: 8px 14px; border-radius: 6px; font-weight: 600; cursor: pointer; }\n"
                    ),
                },
                {
                    "path": "script.js",
                    "language": "javascript",
                    "content": (
                        "window.filterTasks = function filterTasks(tasks, minPriority) {\n"
                        "  return (tasks || [])\n"
                        "    .filter((t) => Number(t.priority) >= Number(minPriority))\n"
                        "    .sort((a, b) => b.priority - a.priority);\n"
                        "};\n\n"
                        "document.getElementById('addSampleBtn')?.addEventListener('click', () => {\n"
                        "  const board = document.getElementById('taskBoard');\n"
                        "  const item = document.createElement('div');\n"
                        "  item.className = 'task-item';\n"
                        "  item.textContent = 'Dispatched Job #' + (board.children.length + 1);\n"
                        "  board.appendChild(item);\n"
                        "});\n"
                    ),
                },
            ],
            "test_cases": [
                {
                    "id": "contest-tc-1",
                    "name": "filterTasks filters & sorts descending",
                    "description": "window.filterTasks([{id:1,priority:2},{id:2,priority:9},{id:3,priority:5}], 4) -> [id:2, id:3]",
                    "assertion_js": (
                        "if (typeof window.filterTasks !== 'function') return false;\n"
                        "const out = window.filterTasks([{id:1,priority:2},{id:2,priority:9},{id:3,priority:5}], 4);\n"
                        "return Array.isArray(out) && out.length === 2 && out[0].id === 2 && out[1].id === 3;"
                    ),
                    "weight": 2.0,
                    "is_hidden": False,
                },
                {
                    "id": "contest-tc-2",
                    "name": "#taskBoard uses Grid or Flex layout",
                    "description": "Computed display of #taskBoard is grid or flex",
                    "assertion_js": "const b = document.getElementById('taskBoard'); const d = b ? getComputedStyle(b).display : ''; return d === 'grid' || d === 'flex';",
                    "weight": 1.0,
                    "is_hidden": False,
                },
                {
                    "id": "contest-tc-3",
                    "name": "Clicking #addSampleBtn appends .task-item",
                    "description": "DOM click adds a new .task-item node",
                    "assertion_js": (
                        "const b = document.getElementById('taskBoard'); const btn = document.getElementById('addSampleBtn');\n"
                        "if (!b || !btn) return false;\n"
                        "const before = b.querySelectorAll('.task-item').length;\n"
                        "btn.click();\n"
                        "return b.querySelectorAll('.task-item').length === before + 1;"
                    ),
                    "weight": 1.0,
                    "is_hidden": False,
                },
            ],
        },
        display_order=2,
        created_by_id=admin.id,
    )

    cq_3 = Question(
        contest_id=grand_contest.id,
        title="Problem C — Upload Full Project Bundle & Architecture Brief",
        prompt_markdown="Upload a `.zip` or `.pdf` bundle documenting your component architecture and responsive accessibility checklist.",
        question_type="file_upload",
        marks=30.0,
        is_mandatory=False,
        evaluation_mode="manual",
        submission_policy="multiple_latest",
        config={"allowed_extensions": [".pdf", ".zip", ".png", ".md"], "max_files": 3, "max_size_mb": 20},
        display_order=3,
        created_by_id=admin.id,
    )
    db.add_all([cq_1, cq_2, cq_3])
    db.flush()

    # 6. Certificate Templates & Verified Sample Certificate
    tpl_seg = CertificateTemplate(
        name="Segment Mastery Certificate",
        certificate_type="segment_completion",
        title_text="Certificate of Segment Mastery",
        subtitle_text="This officially certifies that",
        body_template="has successfully completed all video lectures, coding labs, and assessments in {{context_name}}.",
        organization_name="Vektor Engineering Academy",
        signatory_name="Dr. Rafiqul Alam",
        signatory_title="Program Chair, Vektor Championship",
        accent_hex="#10B981",
        background_style="obsidian_gold",
    )
    tpl_contest = CertificateTemplate(
        name="Grand Contest Laureate Certificate",
        certificate_type="contest_ranking",
        title_text="Grand Final Laureate",
        subtitle_text="Awarded with distinction to",
        body_template="for outstanding competitive engineering performance in {{context_name}}.",
        organization_name="Vektor Engineering Academy",
        signatory_name="Nadia Rahman",
        signatory_title="Chief Contest Director",
        accent_hex="#F59E0B",
        background_style="cyber_emerald",
    )
    tpl_quest = CertificateTemplate(
        name="Special Side-Quest Commendation",
        certificate_type="side_quest",
        title_text="Special Technical Commendation",
        subtitle_text="Presented to",
        body_template="in recognition of solving hidden architectural challenges in {{context_name}}.",
        organization_name="Vektor Engineering Academy",
        signatory_name="Tariq Hasan",
        signatory_title="Principal Runtime Instructor",
        accent_hex="#06B6D4",
        background_style="minimal_ivory",
    )
    db.add_all([tpl_seg, tpl_contest, tpl_quest])
    db.flush()

    # 7. Achievements, Side Quests & Backend-Validated Easter Eggs
    ach_1 = Achievement(
        code="FIRST_TUTORIAL_MASTERED",
        title="First Module Online",
        description="Complete 100% of required videos and assessments in a tutorial.",
        category="milestone",
        icon_name="CheckCircle2",
        points=25.0,
        is_hidden=False,
    )
    ach_2 = Achievement(
        code="CODE_ARCHITECT",
        title="Sandbox Architect",
        description="Submit your first multi-file HTML/CSS/JS solution through the isolated playground.",
        category="milestone",
        icon_name="Code2",
        points=25.0,
        is_hidden=False,
    )
    ach_3 = Achievement(
        code="GRAND_CONTESTANT",
        title="Arena Contender",
        description="Enter the official Grand Final Contest Arena.",
        category="contest",
        icon_name="Trophy",
        points=30.0,
        is_hidden=False,
    )
    ach_4 = Achievement(
        code="KONAMI_KERNEL",
        title="Kernel Signal // Konami Override",
        description="Discovered the hidden developer terminal sequence or pressed the secret command chord.",
        category="easter_egg",
        icon_name="Terminal",
        points=40.0,
        is_hidden=True,
        secret_trigger="VEKTOR::KERNEL_2026",
    )
    ach_5 = Achievement(
        code="ARCHITECT_HANDSHAKE",
        title="Architect's Handshake",
        description="Inspected the interactive blueprint node on the Meet the Developer page.",
        category="easter_egg",
        icon_name="Cpu",
        points=35.0,
        is_hidden=True,
        secret_trigger="VEKTOR::ARCHITECT_NODE",
    )
    ach_seg_done = Achievement(
        code="SEGMENT_COMPLETION_BADGE",
        title="Segment Specialist Badge",
        description="Completed 100% of published tutorials and mandatory assessments in an assigned learning segment.",
        category="completion_badge",
        icon_name="Award",
        points=40.0,
        is_hidden=False,
    )
    ach_curr_done = Achievement(
        code="CURRICULUM_COMPLETION_BADGE",
        title="Curriculum Master Badge",
        description="Completed 100% of all tutorials, videos, and assessments across every assigned learning segment.",
        category="completion_badge",
        icon_name="GraduationCap",
        points=75.0,
        is_hidden=False,
    )
    ach_full_done = Achievement(
        code="FULL_PLATFORM_COMPLETION_BADGE",
        title="Grand Champion Completion Badge",
        description="Completed everything: 100% of every assigned segment, tutorial, assessment, and finalized the Grand Contest.",
        category="completion_badge",
        icon_name="Crown",
        points=150.0,
        is_hidden=False,
    )
    db.add_all([ach_1, ach_2, ach_3, ach_4, ach_5, ach_seg_done, ach_curr_done, ach_full_done])
    db.flush()

    # 8. Seed realistic submissions, evaluations & verified certificate for leaderboard & review queues
    sub_zara_1 = Submission(
        student_id=stu_2.id,
        question_id=q_mcq.id,
        tutorial_id=tut_1.id,
        version=1,
        idempotency_key=uuid.uuid4().hex,
        answer_payload={"selected_options": ["a"]},
        evaluation_status="auto_graded",
        auto_marks=10.0,
        marks_awarded=10.0,
        max_marks=10.0,
        feedback="Correct answer.",
        results_published=True,
        submitted_at=now - timedelta(days=2),
        evaluated_at=now - timedelta(days=2),
    )
    sub_zara_2 = Submission(
        student_id=stu_2.id,
        question_id=q_blank.id,
        tutorial_id=tut_1.id,
        version=1,
        idempotency_key=uuid.uuid4().hex,
        answer_payload={"blanks": ["main"]},
        evaluation_status="auto_graded",
        auto_marks=10.0,
        marks_awarded=10.0,
        max_marks=10.0,
        feedback="Matched 1/1 blanks.",
        results_published=True,
        submitted_at=now - timedelta(days=2, hours=-1),
        evaluated_at=now - timedelta(days=2, hours=-1),
    )
    sub_zara_3 = Submission(
        student_id=stu_2.id,
        question_id=q_coding_1.id,
        tutorial_id=tut_1.id,
        version=1,
        idempotency_key=uuid.uuid4().hex,
        code_files=q_coding_1.config["starter_files"],
        test_results=[
            {"id": "tc-grid-display", "passed": True},
            {"id": "tc-three-cards", "passed": True},
            {"id": "tc-sum-fn", "passed": True},
        ],
        evaluation_status="auto_graded",
        auto_marks=25.0,
        marks_awarded=25.0,
        max_marks=25.0,
        feedback="Passed 3/3 automated specification checks.",
        results_published=True,
        submitted_at=now - timedelta(days=1, hours=4),
        evaluated_at=now - timedelta(days=1, hours=4),
    )

    sub_farhan_1 = Submission(
        student_id=stu_1.id,
        question_id=q_mcq.id,
        tutorial_id=tut_1.id,
        version=1,
        idempotency_key=uuid.uuid4().hex,
        answer_payload={"selected_options": ["a"]},
        evaluation_status="auto_graded",
        auto_marks=10.0,
        marks_awarded=10.0,
        max_marks=10.0,
        feedback="Correct answer.",
        results_published=True,
        submitted_at=now - timedelta(days=1),
        evaluated_at=now - timedelta(days=1),
    )
    sub_farhan_pending = Submission(
        student_id=stu_1.id,
        question_id=q_desc_js.id,
        tutorial_id=tut_2.id,
        version=1,
        idempotency_key=uuid.uuid4().hex,
        answer_payload={
            "text": (
                "Attaching a single delegated click listener to the parent <ul> keeps memory O(1) regardless of how many "
                "<li> rows are rendered or dynamically inserted later. Because events bubble up from nested <span> or <svg> "
                "icons inside an <li>, we must call event.target.closest('li') and verify ul.contains(matchedLi) so clicks on "
                "nested elements still resolve to the intended list item."
            )
        },
        evaluation_status="pending_manual",
        auto_marks=0.0,
        marks_awarded=0.0,
        max_marks=15.0,
        feedback="Queued for instructor evaluation.",
        results_published=False,
        submitted_at=now - timedelta(hours=3),
    )
    sub_rafi_1 = Submission(
        student_id=stu_3.id,
        question_id=q_mcq.id,
        tutorial_id=tut_1.id,
        version=1,
        idempotency_key=uuid.uuid4().hex,
        answer_payload={"selected_options": ["a"]},
        evaluation_status="auto_graded",
        auto_marks=10.0,
        marks_awarded=10.0,
        max_marks=10.0,
        feedback="Correct answer.",
        results_published=True,
        submitted_at=now - timedelta(hours=8),
        evaluated_at=now - timedelta(hours=8),
    )
    db.add_all([sub_zara_1, sub_zara_2, sub_zara_3, sub_farhan_1, sub_farhan_pending, sub_rafi_1])
    db.flush()

    db.add_all(
        [
            VideoProgress(
                student_id=stu_2.id,
                tutorial_id=tut_1.id,
                video_id=v1.id,
                last_position_seconds=585,
                max_watched_seconds=585,
                duration_seconds=600,
                completion_percent=97.5,
                is_completed=True,
            ),
            TutorialProgress(
                student_id=stu_2.id,
                tutorial_id=tut_1.id,
                status="completed",
                completion_percent=100.0,
                completed_at=now - timedelta(days=1),
            ),
            TutorialProgress(
                student_id=stu_1.id,
                tutorial_id=tut_1.id,
                status="in_progress",
                completion_percent=50.0,
            ),
            StudentAchievement(student_id=stu_2.id, achievement_id=ach_1.id),
            StudentAchievement(student_id=stu_2.id, achievement_id=ach_2.id),
            StudentAchievement(student_id=stu_2.id, achievement_id=ach_seg_done.id),
            StudentAchievement(student_id=stu_1.id, achievement_id=ach_2.id),
        ]
    )

    # Issue a real verifiable sample PDF certificate for Zara Tasnim (VKTR-2026-DEMO0001)
    sample_award = CertificateAward(
        verification_code="VKTR-2026-DEMO0001",
        template_id=tpl_seg.id,
        student_id=stu_2.id,
        segment_id=seg_html_css.id,
        context_name=seg_html_css.name,
        custom_note="Completed with 100% assessment accuracy.",
        issued_by_id=admin.id,
        status="issued",
        issued_at=now - timedelta(days=1),
    )
    db.add(sample_award)
    db.flush()
    sample_award.pdf_file_key = generate_certificate_pdf(sample_award, tpl_seg, stu_2, student_code=sp_2.student_code)

    # Welcome announcement
    db.add(
        Announcement(
            title="Grand Final Contest Arena Now Open",
            body="All enrolled participants may now enter the 180-minute Grand Final Web Engineering Contest from the Contest module.",
            scope="platform",
            priority="important",
            is_published=True,
            created_by_id=admin.id,
        )
    )

    db.commit()
