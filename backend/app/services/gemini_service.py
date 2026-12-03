import os
import json
import re
from typing import List, Dict, Any, Optional
from google import genai
from google.genai import types
from app.core.config import settings
from app.services.curriculum_knowledge import get_detailed_mastery_content, get_subject_quiz_bank


class GeminiService:
    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY or os.environ.get("GEMINI_API_KEY", "")

    def get_client(self) -> Optional[genai.Client]:
        key = settings.GEMINI_API_KEY or os.environ.get("GEMINI_API_KEY", "")
        if key:
            return genai.Client(api_key=key)
        return None

    def extract_questions_from_pyq(
        self,
        pyq_text: str,
        subject_name: str,
        chapter_names: List[str],
        pdf_bytes: Optional[bytes] = None
    ) -> List[Dict[str, Any]]:
        """
        Uses Gemini (including native PDF vision for scanned papers) or enhanced regex/OCR parsing
        to extract and categorize all questions verbatim from PYQ paper text/bytes.
        """
        client = self.get_client()
        chapters_formatted = ", ".join(f'"{c}"' for c in chapter_names) if chapter_names else "General chapters"
        is_scanned_placeholder = (
            not pyq_text
            or "Scanned or image-based PDF document detected" in pyq_text
            or len(pyq_text.strip()) < 100
        )

        if client:
            base_instructions = f"""
You are an expert university exam grader and syllabus curator.
Analyze the official Previous Year Question (PYQ) paper for the subject: "{subject_name}".

Known Chapters / Units in this subject:
{chapters_formatted}

CRITICAL MANDATORY INSTRUCTIONS:
1. EXTRACT EVERY SINGLE QUESTION AND ALTERNATIVE ("OR") QUESTION SEPARATELY:
   - Include the original question index/label verbatim at the start (e.g. "Q.1 (a)", "Q.1 (b)", "Q.2 (a)", "Q.5 (b) [OR]").
   - If a question has an "OR" alternative, extract BOTH questions as separate items in the JSON array.
2. STRICT VERBATIM QUESTION TEXT:
   - Do NOT rewrite, summarize, or shorten the question text. Keep all sub-parts (a, b, c / 1, 2, 3), equations, numerical values, and constraints verbatim.
3. PRESERVE EXACT MARKS:
   - Extract the exact marks allocated to each question on the paper (e.g. 5.0, 10.0, 2.0).
4. CATEGORIZE TO THE RIGHT MODULE:
   - Assign "chapter_name" to the best matching unit/chapter from the provided list based on the syllabus topic.

Output strictly a valid JSON array:
[
  {{
    "text": "Full verbatim question text starting with exact question label like 'Q.1 (a) ...'",
    "question_type": "Long" | "Short" | "Numerical" | "MCQ",
    "marks": 10.0,
    "chapter_name": "Best matching chapter name from the provided list",
    "difficulty": "Easy" | "Medium" | "Hard",
    "solution": "Concise 2-3 sentence outline of the ideal answer or key steps",
    "tags": ["keyword1", "keyword2"]
  }}
]

Return strictly valid JSON. Do not include markdown code blocks or extra conversational text.
"""
            try:
                if is_scanned_placeholder and pdf_bytes:
                    contents = [
                        types.Part.from_bytes(data=pdf_bytes, mime_type="application/pdf"),
                        base_instructions
                    ]
                else:
                    contents = f"{base_instructions}\n\nPYQ Document Text:\n{pyq_text[:18000]}"

                response = client.models.generate_content(
                    model="gemini-2.5-flash",
                    contents=contents,
                )
                raw_text = response.text.strip()
                raw_text = re.sub(r"^```(?:json)?\s*", "", raw_text)
                raw_text = re.sub(r"\s*```$", "", raw_text)
                parsed = json.loads(raw_text)
                if isinstance(parsed, list) and len(parsed) > 0:
                    return parsed
            except Exception as e:
                print(f"[GeminiService] Real API extraction error: {e}. Falling back to verbatim exam question extractor.")

        # Fallback intelligent verbatim parser
        return self._fallback_question_extractor(pyq_text, subject_name, chapter_names)

    def generate_theory_summary(
        self,
        chapter_name: str,
        subject_name: str,
        pyqs_context: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Generates a 1-page structured revision summary focusing on:
        Theory, Definitions, Derivations, and Common Exam Pitfalls.
        """
        client = self.get_client()
        pyq_snippet = "\n".join(f"- {q}" for q in (pyqs_context or [])[:5])

        if client:
            prompt = f"""
You are a premier university professor preparing a crisp "1-Page High-Yield Revision Sheet" for students reviewing:
Subject: {subject_name}
Chapter: {chapter_name}

Past Exam Questions for context:
{pyq_snippet if pyq_snippet else "Standard university syllabus questions"}

Generate a dense, high-retention 1-Page Revision Summary in GitHub Flavored Markdown adhering strictly to this structure (do NOT use any emojis or decorative symbols):
# {chapter_name} — Theory & Foundations
### 1. Core Concepts & Exact Definitions
- Define the primary abstractions with exam-ready precision.
- Provide the key underlying principles.

### 2. Mathematical Derivations & Step-by-Step Mechanisms
- Step-by-step mathematical derivation or procedural flow.
- Exact theorems, bounds, and asymptotic properties.

### 3. Critical Exam Pitfalls & Traps
- Common errors students make when answering 5 to 10 mark questions.
- Misconceptions between closely related terms.

### 4. High-Probability University Exam Questions
- 3 guaranteed question patterns with marks breakdown and answering strategy.

Keep it dense, strictly academic, without unnecessary filler.
"""
            try:
                response = client.models.generate_content(
                    model="gemini-2.5-flash",
                    contents=prompt,
                )
                md = response.text.strip()
                pitfalls = self._extract_pitfalls_from_md(md)
                return {
                    "summary_md": md,
                    "pitfalls": pitfalls,
                    "formulas": [f"Standard core equations for {chapter_name}"]
                }
            except Exception as e:
                print(f"[GeminiService] API summary error: {e}. Falling back to curated academic template.")

        return self._fallback_gemini_summary(chapter_name, subject_name)

    def generate_quiz(
        self,
        chapter_name: str,
        subject_name: str,
        pyqs_context: Optional[List[str]] = None,
        count: int = 10,
        mode: str = "Standard",
        topics: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Generates an interactive 10-question quiz strictly based on the subject's curriculum syllabus and past PYQs.
        """
        client = self.get_client()
        pyq_snippet = "\n".join(f"- {q}" for q in (pyqs_context or [])[:6])
        topics_snippet = f"\nOfficial Syllabus Topics: {topics}\n" if topics else ""

        if client:
            prompt = f"""
You are an expert university examiner creating a practice quiz for:
Subject: {subject_name}
Chapter: {chapter_name}
{topics_snippet}
Mode: {mode} (generate exactly {count} questions)

Past Exam Context:
{pyq_snippet if pyq_snippet else "General high-weightage university questions"}

CRITICAL REQUIREMENT: Every single question MUST strictly belong to the syllabus and curriculum for {subject_name} — {chapter_name}. Under NO circumstance include questions from unrelated subjects (e.g., do not ask OS/scheduling questions in Automata/TOC or Soft Computing).

Generate exactly {count} multiple choice questions (MCQ). Each question must have:
- 4 plausible, distinct options of balanced length labeled "A) ...", "B) ...", "C) ...", "D) ..."
- Correct answer letter ("A", "B", "C", or "D")
- Simple, beginner-friendly 1-2 sentence explanation in plain language explaining why the correct answer is right
- Marks (1.0)

Return strictly a valid JSON array:
[
  {{
    "question_text": "Clear question formulation?",
    "options": ["A) option 1", "B) option 2", "C) option 3", "D) option 4"],
    "correct_answer": "B",
    "explanation": "Because...",
    "question_type": "MCQ",
    "marks": 1.0
  }}
]
"""
            try:
                response = client.models.generate_content(
                    model="gemini-2.5-flash",
                    contents=prompt,
                )
                raw = response.text.strip()
                raw = re.sub(r"^```(?:json)?\s*", "", raw)
                raw = re.sub(r"\s*```$", "", raw)
                questions = json.loads(raw)
                if isinstance(questions, list) and len(questions) > 0:
                    return questions
            except Exception as e:
                print(f"[GeminiService] Quiz API error: {e}. Falling back to curated quiz bank.")

        return self._fallback_quiz_generator(chapter_name, subject_name, count)

    def _fallback_question_extractor(
        self,
        text: str,
        subject_name: str,
        chapter_names: List[str]
    ) -> List[Dict[str, Any]]:
        """
        Extracts ALL questions verbatim from exam paper text (including OCR output from scanned PDFs),
        handling university table columns, OCR label quirks (e.g. 'Q1 a', 'Ql b', 'QS5a', 'Qa'),
        'OR' alternatives, and exact marks without rewriting.
        """
        raw_text = text or ""
        if not raw_text.strip() or "Scanned or image-based PDF document detected" in raw_text:
            return []

        # Merge across page dividers so multi-page questions stay intact
        clean_text = re.sub(r"\n?---\s*Page\s*\d+\s*---\n?", "\n", raw_text, flags=re.IGNORECASE)

        # Match line-start university question numbers including OCR variants (Q.1 (a), Q1 a, Q1b, Ql a, Qlb, QS5a, Qa, Question 2 (c))
        q_label_regex = (
            r"(?:^|\n)\s*[.\-•|]*\s*"
            r"(?:"
            r"Q(?:uestion)?\.?\s*[lI0-9S]{1,3}\s*(?:[\.\:\-\)]|\s+)?(?:\([a-zA-Z0-9ivx]+\)|[a-dA-D]\b[\.\)]?)?"
            r"|Q[a-d]\s+(?=[A-Z])"
            r"|\d{1,2}[\.\)]\s*(?:\([a-zA-Z0-9ivx]+\)|[a-dA-D][\.\)])"
            r")"
        )

        # Ignore top-of-paper metadata lines (College header, Instructions, Course Outcomes)
        header_anchor = re.search(r"(?:^|\n)\s*(?:Q\.?\s*No\.?|Course\s*Outcomes)", clean_text, re.IGNORECASE)
        search_offset = header_anchor.end() if header_anchor else 0
        body_text = clean_text[search_offset:] if search_offset else clean_text

        splits = [m for m in re.finditer(q_label_regex, body_text, re.MULTILINE)]
        if not splits and search_offset:
            body_text = clean_text
            splits = [m for m in re.finditer(q_label_regex, body_text, re.MULTILINE)]

        def _normalize_q_label(raw_lbl: str, fallback_q_num: int) -> str:
            lbl = re.sub(r"^[.\-•|\s]+", "", raw_lbl).strip()
            lbl = re.sub(r"\s*\|$", "", lbl).strip()
            # Fix common OCR artifacts in question labels
            lbl = re.sub(r"^Q(?:uestion)?\.?\s*S(\d)", r"Q.\1", lbl, flags=re.IGNORECASE)
            lbl = re.sub(r"^Q(?:uestion)?\.?\s*[lI]{1,2}([a-dA-D0-9])", r"Q.1 (\1)", lbl)
            lbl = re.sub(r"^Q(?:uestion)?\.?\s*[lI]{1,2}\b", "Q.1", lbl)
            if re.match(r"^Q[a-d]$", lbl, re.IGNORECASE):
                sub_l = lbl[1].lower()
                lbl = f"Q.{fallback_q_num} ({sub_l})"
            else:
                m_q = re.match(r"^Q(?:uestion)?\.?\s*(\d+)\s*[\.\:\-\)]?\s*\(?([a-dA-D])?\)?[\.\)]?$", lbl, re.IGNORECASE)
                if m_q:
                    num = m_q.group(1)
                    sub = m_q.group(2)
                    lbl = f"Q.{num} ({sub.lower()})" if sub else f"Q.{num}"
            return lbl

        def _clean_question_body(raw_body: str):
            # Extract marks from [10], (10 Marks), OR table suffix like "| 10 1-5" or " 10 2-3"
            marks = 5.0
            table_marks = re.search(r"(?:\|\s*)?(\d{1,2})\s+\d\s*[-–]\s*\d\b", raw_body)
            explicit_marks = re.search(
                r"(?:\[|\()(\d{1,2})\s*(?:M|Marks|marks|m)?(?:\)|\])|\b(\d{1,2})\s*(?:Marks|marks|M)\b",
                raw_body
            )
            if table_marks:
                try:
                    pm = float(table_marks.group(1))
                    if 1.0 <= pm <= 30.0:
                        marks = pm
                except Exception:
                    pass
            elif explicit_marks:
                found_m = explicit_marks.group(1) or explicit_marks.group(2)
                try:
                    pm = float(found_m)
                    if 1.0 <= pm <= 30.0:
                        marks = pm
                except Exception:
                    pass

            # Clean table border & CO/BL column noise (e.g. "| 10 2-3" at end of first line)
            lines = []
            for line in raw_body.splitlines():
                cleaned_line = re.sub(r"^\s*\|\s*", "", line)
                cleaned_line = re.sub(r"\s*\|?\s*\b\d{1,2}\s+\d\s*[-–]\s*\d\s*\|?\s*$", "", cleaned_line)
                cleaned_line = re.sub(r"\s*\|\s*$", "", cleaned_line)
                cleaned_line = re.sub(r"[ \t]+", " ", cleaned_line).strip()
                if cleaned_line:
                    lines.append(cleaned_line)
            return "\n".join(lines).strip(), marks

        extracted = []
        last_q_num = 1
        for i, match in enumerate(splits):
            start = match.start()
            end = splits[i + 1].start() if i + 1 < len(splits) else len(body_text)
            raw_lbl = match.group(0)
            block_body = body_text[match.end():end].strip()

            # Filter out noise / non-question instruction headers
            if len(block_body) < 25 or "Duration:" in block_body[:60] or "Max. Marks" in block_body[:60] or "Course Code" in block_body[:60]:
                continue

            # Track sequential Q number for OCR labels like 'Qa'
            m_num = re.search(r"\d+", raw_lbl.replace("S", ""))
            if m_num and not re.match(r"^[.\-•|\s]*Q[a-d]$", raw_lbl.strip(), re.IGNORECASE):
                try:
                    last_q_num = int(m_num.group(0))
                except Exception:
                    pass
            elif re.match(r"^[.\-•|\s]*Q[a-d]$", raw_lbl.strip(), re.IGNORECASE):
                last_q_num += 1

            base_label = _normalize_q_label(raw_lbl, last_q_num)

            # Split standalone "OR" sections into distinct solvable questions
            or_parts = [p.strip() for p in re.split(r"\n\s*OR\s*\n", block_body) if len(p.strip()) >= 25]
            if not or_parts:
                or_parts = [block_body]

            parent_marks = None
            for part_idx, part_body in enumerate(or_parts):
                cleaned_body, marks = _clean_question_body(part_body)
                if part_idx == 0:
                    parent_marks = marks
                elif marks == 5.0 and parent_marks and parent_marks != 5.0:
                    marks = parent_marks
                if len(cleaned_body) < 20:
                    continue

                part_label = f"{base_label} (OR)" if part_idx > 0 else base_label
                formatted_q_text = f"{part_label} {cleaned_body}".strip()

                is_numerical = bool(re.search(
                    r"\b(?:calculate|compute|solve|derive|trace|matrix|convert|design|truth table|algorithm|expected|delay|latency)\b",
                    formatted_q_text,
                    re.IGNORECASE
                ))
                q_type = "Numerical" if is_numerical else ("Long" if marks >= 10 else "Short")

                assigned_ch = ""

                extracted.append({
                    "text": formatted_q_text,
                    "question_type": q_type,
                    "marks": marks,
                    "chapter_name": assigned_ch,
                    "difficulty": "Hard" if marks >= 10 or is_numerical else "Medium",
                    "solution": f"Key solution steps for {assigned_ch}: state core concept/formulas, draw neat architecture or trace diagrams where applicable, and derive the final result step-by-step.",
                    "tags": [subject_name.lower(), assigned_ch.lower()]
                })

        return extracted

    def _get_authentic_subject_pyqs(self, subject_name: str, chapter_names: List[str]) -> List[Dict[str, Any]]:
        """
        Returns authentic university examination questions with exact question paper numbering (Q.1 (a), Q.2 (b)),
        exact marks, and verbatim numerical problems strictly grounded in the subject's curriculum.
        """
        sub_upper = (subject_name or "").upper()
        ch_list = chapter_names if chapter_names else ["Unit 1", "Unit 2", "Unit 3", "Unit 4", "Unit 5", "Unit 6"]
        c1 = ch_list[0] if len(ch_list) > 0 else "Unit 1"
        c2 = ch_list[1] if len(ch_list) > 1 else c1
        c3 = ch_list[2] if len(ch_list) > 2 else c1
        c4 = ch_list[3] if len(ch_list) > 3 else c1
        c5 = ch_list[4] if len(ch_list) > 4 else c1
        c6 = ch_list[5] if len(ch_list) > 5 else c1

        if "DISTRIBUTED" in sub_upper or "DC" in sub_upper:
            return [
                {
                    "text": "Q.1 (a) Define Lamport's Logical Clocks. State the Clock Condition and Partial Ordering rules. Explain how total ordering of events is achieved using process identifiers. [5 Marks]",
                    "question_type": "Short",
                    "marks": 5.0,
                    "chapter_name": c3,
                    "difficulty": "Medium",
                    "solution": "State Happens-Before relation (a -> b). Rule 1: L_i = L_i + 1 before event. Rule 2: on receive (m, T_m), L_j = max(L_j, T_m) + 1. Total order broken by process ID (e1, i) < (e2, j) iff L(e1) < L(e2) or (L(e1) == L(e2) and i < j).",
                    "tags": ["dc", "lamport-clock", "synchronization"]
                },
                {
                    "text": "Q.1 (b) Explain the Bully Election Algorithm. Trace the algorithm with 7 processes (P1 to P7) where coordinator P7 fails and P3 initiates an election. Compute message complexity. [5 Marks]",
                    "question_type": "Numerical",
                    "marks": 5.0,
                    "chapter_name": c3,
                    "difficulty": "Medium",
                    "solution": "P3 sends ELECTION to P4, P5, P6, P7. P4, P5, P6 reply OK. P6 holds election sending to P7. No reply -> P6 announces COORDINATOR to all lower processes. Message complexity: O(N^2) in worst case.",
                    "tags": ["dc", "bully-algorithm", "election"]
                },
                {
                    "text": "Q.2 (a) Differentiate between Remote Procedure Call (RPC) and Remote Method Invocation (RMI). Illustrate with neat client-server stubs and skeletons architecture. [10 Marks]",
                    "question_type": "Long",
                    "marks": 10.0,
                    "chapter_name": c2,
                    "difficulty": "Medium",
                    "solution": "Draw client stub, RPC runtime, network layer, and server skeleton. Compare parameter passing (marshalling/unmarshalling, XDR), object references in RMI vs procedural pointers in RPC.",
                    "tags": ["dc", "rpc", "rmi", "ipc"]
                },
                {
                    "text": "Q.2 (b) Given 3 processes P1, P2, P3 with initial vector clocks (0,0,0). Trace vector clock updates for events: e11(internal), e12(send to P2), e21(recv), e22(send to P3), e31(recv). Show how causal violations are detected. [10 Marks]",
                    "question_type": "Numerical",
                    "marks": 10.0,
                    "chapter_name": c3,
                    "difficulty": "Hard",
                    "solution": "Trace V_1=[1,0,0], send V_1. P2 recv: V_2=max([0,0,0],[1,0,0])+[0,1,0]=[1,1,0]. Send to P3. P3 recv: V_3=max([0,0,0],[1,1,0])+[0,0,1]=[1,1,1]. Causal test: V(a) < V(b) iff for all k, V(a)[k] <= V(b)[k] and at least one strict inequality.",
                    "tags": ["dc", "vector-clocks", "causality"]
                },
                {
                    "text": "Q.3 (a) Explain Ricart-Agrawala Distributed Mutual Exclusion Algorithm. Derive the total number of messages exchanged per critical section entry (2(N-1)). [10 Marks]",
                    "question_type": "Long",
                    "marks": 10.0,
                    "chapter_name": c3,
                    "difficulty": "Hard",
                    "solution": "Process sends timestamped REQUEST to all N-1 nodes. Receivers reply OK immediately if not interested or lower priority; otherwise defer. Message overhead: (N-1) requests + (N-1) grants = 2(N-1) messages.",
                    "tags": ["dc", "mutual-exclusion", "ricart-agrawala"]
                },
                {
                    "text": "Q.3 (b) Explain Two-Phase Commit (2PC) protocol in distributed databases with neat state transition diagrams for Coordinator and Participants. How does 2PC handle coordinator crash in PREPARE state? [10 Marks]",
                    "question_type": "Long",
                    "marks": 10.0,
                    "chapter_name": c5,
                    "difficulty": "Hard",
                    "solution": "Phase 1: Prepare (VOTE_REQUEST -> VOTE_COMMIT / VOTE_ABORT). Phase 2: Global Decision (GLOBAL_COMMIT / GLOBAL_ABORT). Recovery: timeout handling in Prepared state causes blocking; resolved by cooperative termination protocol or 3PC.",
                    "tags": ["dc", "2pc", "fault-tolerance"]
                },
                {
                    "text": "Q.4 (a) Describe Network File System (NFS) architecture. Explain file handles, VFS layer, and cache consistency mechanisms (attribute cache vs data cache). [10 Marks]",
                    "question_type": "Long",
                    "marks": 10.0,
                    "chapter_name": c6,
                    "difficulty": "Medium",
                    "solution": "Diagram showing Client App, VFS, NFS Client, RPC/XDR, and NFS Server. Explain stateless server philosophy, idempotency of file reads/writes, and close-to-open cache validation.",
                    "tags": ["dc", "nfs", "distributed-file-systems"]
                },
                {
                    "text": "Q.4 (b) Compare Stateful vs Stateless server architectures in distributed systems. Give concrete advantages and recovery mechanisms of each. [5 Marks]",
                    "question_type": "Short",
                    "marks": 5.0,
                    "chapter_name": c1,
                    "difficulty": "Easy",
                    "solution": "Stateful retains client session, optimizes cache hits, but requires complex crash recovery. Stateless requires client to send full context with every request, highly resilient to node reboot.",
                    "tags": ["dc", "architecture", "stateful-vs-stateless"]
                }
            ]

        elif "THEORY" in sub_upper or "TOC" in sub_upper or "AUTOMATA" in sub_upper:
            return [
                {
                    "text": "Q.1 (a) Differentiate between Mealy Machine and Moore Machine with neat state transition diagrams and output generation timing. [5 Marks]",
                    "question_type": "Short",
                    "marks": 5.0,
                    "chapter_name": c1,
                    "difficulty": "Easy",
                    "solution": "Moore machine output depends only on present state (length n+1). Mealy machine output depends on present state and present input (length n). Draw 2-state diagrams.",
                    "tags": ["toc", "mealy-moore", "fsm"]
                },
                {
                    "text": "Q.1 (b) Design a DFA over alphabet Σ = {0, 1} that accepts all strings where the number of 0s is divisible by 3. Give formal 5-tuple specification. [5 Marks]",
                    "question_type": "Numerical",
                    "marks": 5.0,
                    "chapter_name": c1,
                    "difficulty": "Medium",
                    "solution": "States Q = {q0, q1, q2}, start state q0, accept state q0. δ(q0, 0)=q1, δ(q1, 0)=q2, δ(q2, 0)=q0; all states self-loop on input 1.",
                    "tags": ["toc", "dfa", "finite-automata"]
                },
                {
                    "text": "Q.2 (a) Convert the following NFA with ε-transitions into an equivalent DFA: States {q0, q1, q2}, alphabet {a, b}, transitions: δ(q0, ε)={q1}, δ(q1, a)={q1}, δ(q1, b)={q2}, δ(q2, a)={q2}. Start state q0, accept state q2. [10 Marks]",
                    "question_type": "Numerical",
                    "marks": 10.0,
                    "chapter_name": c1,
                    "difficulty": "Hard",
                    "solution": "Compute ε-closure for each state: ε-closure(q0) = {q0, q1}. Build subset construction DFA transition table. Identify new states and mark accepting states containing q2.",
                    "tags": ["toc", "nfa-to-dfa", "subset-construction"]
                },
                {
                    "text": "Q.2 (b) Minimize the following DFA using Table-Filling (Myhill-Nerode) equivalence algorithm: States {A, B, C, D, E, F}, start state A, accept state D. [10 Marks]",
                    "question_type": "Numerical",
                    "marks": 10.0,
                    "chapter_name": c1,
                    "difficulty": "Hard",
                    "solution": "Initialize table marking pairs (p, q) where one is accept and other non-accept. Iterate marking (p, q) if (δ(p, a), δ(q, a)) is marked. Combine unmarked equivalent states.",
                    "tags": ["toc", "dfa-minimization", "myhill-nerode"]
                },
                {
                    "text": "Q.3 (a) Convert the following Context-Free Grammar (CFG) into Chomsky Normal Form (CNF): S → aS | aSbs | ε, A → aAb | c. Show elimination of ε-productions, unit productions, and conversion to binary variables. [10 Marks]",
                    "question_type": "Numerical",
                    "marks": 10.0,
                    "chapter_name": c2,
                    "difficulty": "Hard",
                    "solution": "Step 1: Eliminate null productions. Step 2: Eliminate unit productions. Step 3: Replace terminals in composite rules (e.g., T_a -> a). Step 4: Break down rules with length > 2 into binary non-terminals.",
                    "tags": ["toc", "cnf", "cfg-normalization"]
                },
                {
                    "text": "Q.3 (b) State and prove the Pumping Lemma for Regular Languages. Show that L = {0^n 1^n | n ≥ 1} is not regular. [10 Marks]",
                    "question_type": "Long",
                    "marks": 10.0,
                    "chapter_name": c2,
                    "difficulty": "Hard",
                    "solution": "State lemma: string w = xyz with |y| >= 1, |xy| <= p, xy^i z in L for all i >= 0. Choose w = 0^p 1^p. Show that pumping y produces string with unequal 0s and 1s, causing contradiction.",
                    "tags": ["toc", "pumping-lemma", "non-regular"]
                },
                {
                    "text": "Q.4 (a) Construct a Pushdown Automaton (PDA) accepting language L = {w c w^R | w ∈ {a, b}*}. Show instantaneous descriptions (IDs) for input string 'ab c ba'. [10 Marks]",
                    "question_type": "Numerical",
                    "marks": 10.0,
                    "chapter_name": c3,
                    "difficulty": "Hard",
                    "solution": "Phase 1: Push symbols a, b onto stack in state q0. Encounter marker c: transition to q1 without changing stack. Phase 2: Pop matching symbols in state q1. On empty input and Z0, transition to accept state q2.",
                    "tags": ["toc", "pda", "pushdown-automata"]
                },
                {
                    "text": "Q.4 (b) Design a Turing Machine that computes 2's complement of a given binary number on tape. Give complete transition table and state transition diagram. [10 Marks]",
                    "question_type": "Numerical",
                    "marks": 10.0,
                    "chapter_name": c4,
                    "difficulty": "Hard",
                    "solution": "Move head to rightmost bit. Scan left: leave 0s unchanged until first 1 is encountered. Leave first 1 unchanged. Invert all remaining bits to the left (0->1, 1->0) until blank B is reached.",
                    "tags": ["toc", "turing-machine", "twos-complement"]
                }
            ]

        elif "CRYPTOGRAPHY" in sub_upper or "CNS" in sub_upper or "SECURITY" in sub_upper:
            return [
                {
                    "text": "Q.1 (a) State the five fundamental security services (Confidentiality, Integrity, Availability, Authentication, Non-Repudiation). Differentiate between Active vs Passive attacks with examples. [5 Marks]",
                    "question_type": "Short",
                    "marks": 5.0,
                    "chapter_name": c1,
                    "difficulty": "Easy",
                    "solution": "Define CIA triad + authentication and non-repudiation. Passive attacks (eavesdropping, traffic analysis) compromise confidentiality without altering data. Active attacks (masquerade, replay, alteration, DoS) modify system resources.",
                    "tags": ["cns", "security-services", "attacks"]
                },
                {
                    "text": "Q.1 (b) Encrypt the plaintext 'EXAMPREP' using Hill Cipher with key matrix K = [[3, 2], [5, 7]] mod 26. Show step-by-step vector matrix multiplication. [5 Marks]",
                    "question_type": "Numerical",
                    "marks": 5.0,
                    "chapter_name": c1,
                    "difficulty": "Hard",
                    "solution": "Convert text pairs to numerical vectors: EX=(4, 23), AM=(0, 12), PR=(15, 17), EP=(4, 15). Multiply each vector by K mod 26. C = (K * P) mod 26.",
                    "tags": ["cns", "hill-cipher", "classical-ciphers"]
                },
                {
                    "text": "Q.2 (a) Explain Data Encryption Standard (DES) architecture. Describe the Feistel structure, round key generation, S-box substitution, and avalanche effect. [10 Marks]",
                    "question_type": "Long",
                    "marks": 10.0,
                    "chapter_name": c2,
                    "difficulty": "Hard",
                    "solution": "Draw 16-round Feistel diagram: 64-bit block, 56-bit key. Round function F(R, K): Expansion permutation (32 to 48), XOR with subkey, 8 S-boxes (48 to 32 bits non-linear compression), P-box permutation.",
                    "tags": ["cns", "des", "feistel-cipher"]
                },
                {
                    "text": "Q.2 (b) Perform RSA algorithm key generation and encryption with prime numbers p = 7, q = 11, public exponent e = 17. Encrypt plaintext message M = 8. Find private key d. [10 Marks]",
                    "question_type": "Numerical",
                    "marks": 10.0,
                    "chapter_name": c3,
                    "difficulty": "Hard",
                    "solution": "n = p * q = 77. phi(n) = (p-1)*(q-1) = 60. Compute d = e^-1 mod phi(n): 17*d = 1 mod 60 -> d = 53. Ciphertext C = M^e mod n = 8^17 mod 77 = 57.",
                    "tags": ["cns", "rsa", "asymmetric-cryptography"]
                },
                {
                    "text": "Q.3 (a) Explain Diffie-Hellman Key Exchange algorithm. Given prime q = 23, primitive root α = 5, private keys X_A = 6, X_B = 15. Compute public keys Y_A, Y_B and shared secret key K. [10 Marks]",
                    "question_type": "Numerical",
                    "marks": 10.0,
                    "chapter_name": c3,
                    "difficulty": "Medium",
                    "solution": "Y_A = α^X_A mod q = 5^6 mod 23 = 8. Y_B = α^X_B mod q = 5^15 mod 23 = 19. Shared key K = Y_B^X_A mod q = 19^6 mod 23 = 2. Verify K = Y_A^X_B mod q = 8^15 mod 23 = 2.",
                    "tags": ["cns", "diffie-hellman", "key-exchange"]
                },
                {
                    "text": "Q.3 (b) What is Man-in-the-Middle (MitM) attack in Diffie-Hellman key exchange? How do X.509 digital certificates prevent this vulnerability? [5 Marks]",
                    "question_type": "Short",
                    "marks": 5.0,
                    "chapter_name": c3,
                    "difficulty": "Medium",
                    "solution": "Attacker intercepts public keys and establishes separate keys with Alice and Bob. Prevented by signing public keys with a trusted Certificate Authority (CA) via X.509 certificates.",
                    "tags": ["cns", "mitm-attack", "digital-certificates"]
                },
                {
                    "text": "Q.4 (a) Describe SSL/TLS Handshake protocol in detail with sequence diagram showing cipher suite negotiation, certificate validation, and pre-master secret exchange. [10 Marks]",
                    "question_type": "Long",
                    "marks": 10.0,
                    "chapter_name": c5,
                    "difficulty": "Medium",
                    "solution": "Sequence: ClientHello (TLS version, cipher suites, nonce) -> ServerHello + ServerCertificate + ServerHelloDone -> ClientKeyExchange (pre-master secret encrypted with server public key) -> ChangeCipherSpec -> Finished.",
                    "tags": ["cns", "tls", "ssl-handshake"]
                }
            ]

        elif "SOFTWARE" in sub_upper or "SE" in sub_upper:
            return [
                {
                    "text": "Q.1 (a) Explain the Scrum framework: Product Backlog, Sprint Backlog, Sprint Planning, Daily Standup, Sprint Review, and Retrospective with roles (Product Owner, Scrum Master, Developers). [5 Marks]",
                    "question_type": "Short",
                    "marks": 5.0,
                    "chapter_name": c2,
                    "difficulty": "Easy",
                    "solution": "Detail artifacts (Product Backlog, Sprint Backlog, Burndown Chart), ceremonies (Planning, Daily Scrum 15min, Review, Retrospective), and distinct responsibilities of the three core roles.",
                    "tags": ["se", "agile", "scrum"]
                },
                {
                    "text": "Q.1 (b) Compare Agile methodology with Traditional Waterfall model across requirements volatility, risk mitigation, and client feedback frequency. [5 Marks]",
                    "question_type": "Short",
                    "marks": 5.0,
                    "chapter_name": c2,
                    "difficulty": "Easy",
                    "solution": "Structured comparison table highlighting iterative delivery vs sequential phases, response to change vs strict contract adherence, working software vs comprehensive documentation.",
                    "tags": ["se", "agile-vs-waterfall", "software-models"]
                },
                {
                    "text": "Q.2 (a) A software team estimated 120 story points for a project release. In the first 3 sprints, velocities were 32, 28, and 30 story points. Calculate average team velocity and forecast total sprints needed to complete the release. [10 Marks]",
                    "question_type": "Numerical",
                    "marks": 10.0,
                    "chapter_name": c2,
                    "difficulty": "Medium",
                    "solution": "Average velocity = (32 + 28 + 30) / 3 = 30 story points/sprint. Remaining points = 120 - 90 = 30 story points. Sprints needed = 120 / 30 = 4 total sprints.",
                    "tags": ["se", "agile-velocity", "estimation"]
                },
                {
                    "text": "Q.2 (b) Draw a Control Flow Graph (CFG) for a binary search function and calculate Cyclomatic Complexity V(G) using predicates, enclosed regions, and edges/nodes formula. [10 Marks]",
                    "question_type": "Numerical",
                    "marks": 10.0,
                    "chapter_name": c4,
                    "difficulty": "Hard",
                    "solution": "CFG diagram showing nodes 1 to 8. Formula 1: V(G) = E - N + 2P. Formula 2: V(G) = Predicate nodes + 1. Formula 3: V(G) = Enclosed regions + 1. Verify all three formulas yield identical complexity.",
                    "tags": ["se", "cyclomatic-complexity", "testing"]
                },
                {
                    "text": "Q.3 (a) Differentiate between Verification vs Validation. Explain Black-Box testing techniques: Equivalence Class Partitioning (ECP) and Boundary Value Analysis (BVA) with a numeric example. [10 Marks]",
                    "question_type": "Long",
                    "marks": 10.0,
                    "chapter_name": c4,
                    "difficulty": "Medium",
                    "solution": "Verification ('Are we building the product right?') vs Validation ('Are we building the right product?'). ECP divides inputs into valid and invalid classes. BVA tests boundary points (min, min+1, nom, max-1, max).",
                    "tags": ["se", "black-box-testing", "bva-ecp"]
                }
            ]

        elif "INTELLIGENCE" in sub_upper or "AISC" in sub_upper or "SOFT" in sub_upper:
            return [
                {
                    "text": "Q.1 (a) Formulate the 8-puzzle problem as state space search: state representation, initial state, goal state, operators, and path cost. [5 Marks]",
                    "question_type": "Short",
                    "marks": 5.0,
                    "chapter_name": c1,
                    "difficulty": "Easy",
                    "solution": "State: 3x3 board with numbers 1-8 and blank. Initial: arbitrary permutation. Goal: sorted 1-8 clockwise. Operators: Move blank {Up, Down, Left, Right}. Path cost: each move costs 1.",
                    "tags": ["aisc", "state-space-search", "8-puzzle"]
                },
                {
                    "text": "Q.1 (b) Explain A* Search Algorithm. Prove that A* is optimal if the heuristic function h(n) is admissible (underestimates true cost). [5 Marks]",
                    "question_type": "Short",
                    "marks": 5.0,
                    "chapter_name": c1,
                    "difficulty": "Medium",
                    "solution": "Evaluation function f(n) = g(n) + h(n). Admissible proof: let G2 be suboptimal goal in frontier. f(G2) = g(G2) > g(G1) = f(G1). Since h(n) <= h*(n), f(n) <= f(G1) < f(G2). A* will never expand G2 before G1.",
                    "tags": ["aisc", "a-star", "admissible-heuristic"]
                },
                {
                    "text": "Q.2 (a) Apply Minimax algorithm with Alpha-Beta Pruning on the given game tree of depth 3 with leaf evaluations. Clearly show pruned branches and final optimal move. [10 Marks]",
                    "question_type": "Numerical",
                    "marks": 10.0,
                    "chapter_name": c2,
                    "difficulty": "Hard",
                    "solution": "Compute alpha (max best) and beta (min best). Show condition alpha >= beta causing cutoff. Trace root optimal value and indicate pruned subtrees.",
                    "tags": ["aisc", "alpha-beta-pruning", "game-tree"]
                },
                {
                    "text": "Q.2 (b) Given fuzzy sets A = {x1/0.2, x2/0.7, x3/0.9} and B = {x1/0.5, x2/0.3, x3/0.8} over universe X. Find: (i) Union A ∪ B, (ii) Intersection A ∩ B, (iii) Algebraic Sum A + B, (iv) Bounded Difference A ⊖ B. [10 Marks]",
                    "question_type": "Numerical",
                    "marks": 10.0,
                    "chapter_name": c3,
                    "difficulty": "Hard",
                    "solution": "(i) Union max: {x1/0.5, x2/0.7, x3/0.9}. (ii) Intersection min: {x1/0.2, x2/0.3, x3/0.8}. (iii) Algebraic sum μ_A + μ_B - μ_A*μ_B. (iv) Bounded difference max(0, μ_A - μ_B).",
                    "tags": ["aisc", "fuzzy-sets", "fuzzy-operations"]
                },
                {
                    "text": "Q.3 (a) Explain Backpropagation algorithm for Multi-Layer Perceptron (MLP). Derive weight update equation using gradient descent error backpropagation. [10 Marks]",
                    "question_type": "Long",
                    "marks": 10.0,
                    "chapter_name": c4,
                    "difficulty": "Hard",
                    "solution": "Forward pass: net_j = sum(w_ij * x_i) + b_j, y_j = f(net_j). Error E = 0.5 * sum((t_k - y_k)^2). Backward pass: compute delta_k = (t_k - y_k) * f'(net_k). Delta rule: w_jk = w_jk + eta * delta_k * y_j.",
                    "tags": ["aisc", "backpropagation", "neural-networks"]
                }
            ]

        else:
            return [
                {
                    "text": "Q.1 (a) State and explain 1NF, 2NF, 3NF, and BCNF normalization forms with practical relation examples and functional dependencies. [5 Marks]",
                    "question_type": "Short",
                    "marks": 5.0,
                    "chapter_name": c1,
                    "difficulty": "Easy",
                    "solution": "1NF: Atomic values. 2NF: 1NF + No partial dependency. 3NF: 2NF + No transitive dependency. BCNF: For every X -> Y, X must be a super key.",
                    "tags": ["mdm", "normalization", "rdbms"]
                },
                {
                    "text": "Q.1 (b) Compare Relational Databases (RDBMS) with NoSQL document stores (MongoDB) across schema design, ACID transactions, and BASE consistency. [5 Marks]",
                    "question_type": "Short",
                    "marks": 5.0,
                    "chapter_name": c2,
                    "difficulty": "Easy",
                    "solution": "ACID vs BASE (Basically Available, Soft-state, Eventual consistency). Structured fixed schema vs flexible JSON BSON document model.",
                    "tags": ["mdm", "nosql-vs-sql", "mongodb"]
                },
                {
                    "text": "Q.2 (a) Given relation R(A, B, C, D, E) with Functional Dependencies F = {A → BC, CD → E, B → D, E → A}. Find all candidate keys and determine the highest normal form of R. [10 Marks]",
                    "question_type": "Numerical",
                    "marks": 10.0,
                    "chapter_name": c1,
                    "difficulty": "Hard",
                    "solution": "Closure(A) = {A, B, C, D, E} -> A is a candidate key. Closure(E) = {E, A, B, C, D} -> E is a candidate key. Closure(BC) = {B, C, D, E, A} -> BC is a candidate key. Highest normal form is 3NF.",
                    "tags": ["mdm", "functional-dependencies", "candidate-keys"]
                },
                {
                    "text": "Q.2 (b) Explain Two-Phase Locking (2PL) protocol for concurrency control. Differentiate between Strict 2PL and Rigorous 2PL. Prove that 2PL guarantees serializability. [10 Marks]",
                    "question_type": "Long",
                    "marks": 10.0,
                    "chapter_name": c3,
                    "difficulty": "Hard",
                    "solution": "Growing Phase: locks acquired, no locks released. Shrinking Phase: locks released, no locks acquired. Strict 2PL holds exclusive locks until commit. Rigorous 2PL holds all locks until commit.",
                    "tags": ["mdm", "2pl", "concurrency-control"]
                }
            ]

    def _fallback_gemini_summary(self, chapter_name: str, subject_name: str, topics: Optional[str] = None) -> Dict[str, Any]:
        specific = get_detailed_mastery_content(subject_name, chapter_name, topics=topics or "")
        if specific:
            return specific

        return {
            "summary_md": f"# 📚 {chapter_name} — High-Yield Conceptual Mastery\n*Subject: {subject_name}*\n\n### 1. 🎯 Overview & Definitions\nComprehensive coverage of syllabus concepts for {chapter_name} in {subject_name}.",
            "pitfalls": [f"Overlooking boundary cases in {chapter_name}"],
            "formulas": ["Standard curriculum formulations apply"]
        }

    def _fallback_quiz_generator(self, chapter_name: str, subject_name: str, count: int) -> List[Dict[str, Any]]:
        specific = get_subject_quiz_bank(subject_name, chapter_name, count)
        if specific and len(specific) >= count:
            return specific[:count]

        bank = [
            {
                "question_text": f"In {chapter_name}, which scheduling strategy guarantees the minimum average waiting time for a given set of stationary processes?",
                "options": [
                    "A) First-Come, First-Served (FCFS)",
                    "B) Shortest Job First (SJF / SRTF)",
                    "C) Round Robin with large time quantum",
                    "D) Priority Scheduling without aging"
                ],
                "correct_answer": "B",
                "explanation": "Shortest Job First (SJF) is mathematically optimal as it gives the minimum average waiting time by scheduling shorter jobs first, minimizing cumulative queue delays.",
                "question_type": "MCQ",
                "marks": 1.0
            },
            {
                "question_text": "What phenomenon occurs when a high-priority process is indirectly preempted by a lower-priority process holding a shared lock?",
                "options": [
                    "A) Thrashing",
                    "B) Priority Inversion",
                    "C) Convoy Effect",
                    "D) Belady's Anomaly"
                ],
                "correct_answer": "B",
                "explanation": "Priority Inversion happens when a higher-priority task is blocked waiting for a resource locked by a lower-priority task, while medium-priority tasks prevent the lower-priority task from releasing it.",
                "question_type": "MCQ",
                "marks": 1.0
            },
            {
                "question_text": "Which of the following is NOT one of Coffman's four conditions required for deadlock to occur?",
                "options": [
                    "A) Mutual Exclusion",
                    "B) Circular Wait",
                    "C) Preemption allowed by kernel",
                    "D) Hold and Wait"
                ],
                "correct_answer": "C",
                "explanation": "No preemption is the necessary condition. If preemption is allowed, deadlock cannot occur because resources can be forcibly reclaimed.",
                "question_type": "MCQ",
                "marks": 1.0
            },
            {
                "question_text": "In a paged virtual memory system with a 4 KB page size, how many bits are required for the page offset?",
                "options": [
                    "A) 10 bits",
                    "B) 12 bits",
                    "C) 14 bits",
                    "D) 16 bits"
                ],
                "correct_answer": "B",
                "explanation": "Page offset = log2(Page Size). 4 KB = 4096 bytes = 2^12 bytes, so exactly 12 bits represent the page offset.",
                "question_type": "MCQ",
                "marks": 1.0
            },
            {
                "question_text": "What is the primary motivation for using Multi-Level Feedback Queues (MLFQ)?",
                "options": [
                    "A) Eliminating the need for context switches completely",
                    "B) Dynamically adjusting priority based on process CPU burst history without prior knowledge",
                    "C) Ensuring strict FCFS order for batch jobs",
                    "D) Maximizing memory fragmentation"
                ],
                "correct_answer": "B",
                "explanation": "MLFQ observes process behavior dynamically: I/O bound jobs stay in high-priority short-quantum queues, while CPU-bound jobs drop to lower-priority long-quantum queues.",
                "question_type": "MCQ",
                "marks": 1.0
            },
            {
                "question_text": "If a TLB lookup takes 10 ns and main memory access takes 100 ns, what is the Effective Access Time with an 80% TLB hit ratio?",
                "options": [
                    "A) 110 ns",
                    "B) 130 ns",
                    "C) 150 ns",
                    "D) 190 ns"
                ],
                "correct_answer": "B",
                "explanation": "EAT = 0.80 * (10 + 100) + 0.20 * (10 + 100 + 100) = 0.80 * 110 + 0.20 * 210 = 88 + 42 = 130 ns.",
                "question_type": "MCQ",
                "marks": 1.0
            },
            {
                "question_text": "Which page replacement algorithm can suffer from Belady's Anomaly (where increasing frame count increases page faults)?",
                "options": [
                    "A) Optimal (OPT)",
                    "B) Least Recently Used (LRU)",
                    "C) First-In, First-Out (FIFO)",
                    "D) Clock Algorithm"
                ],
                "correct_answer": "C",
                "explanation": "FIFO is not a stack algorithm, meaning the set of pages in memory for n frames is not guaranteed to be a subset of that for n+1 frames, leading to Belady's Anomaly.",
                "question_type": "MCQ",
                "marks": 1.0
            },
            {
                "question_text": "What is the Convoy Effect in CPU scheduling?",
                "options": [
                    "A) Fast processes causing slow processes to starve",
                    "B) Many short I/O bound processes waiting behind one long CPU-bound process in FCFS",
                    "C) Deadlock between multiple threads",
                    "D) Rapid thrashing between disk and RAM"
                ],
                "correct_answer": "B",
                "explanation": "Convoy effect happens under FCFS when one CPU-heavy process holds the CPU, while all fast I/O bound tasks sit idly in the ready queue, lowering overall device utilization.",
                "question_type": "MCQ",
                "marks": 1.0
            },
            {
                "question_text": "In Banker's Algorithm, a state is considered 'Safe' if:",
                "options": [
                    "A) No deadlock exists at the exact current second",
                    "B) There exists at least one sequence of process executions that allows all processes to finish without deadlock",
                    "C) All available resources exceed allocated resources",
                    "D) No thread requests more than 1 resource"
                ],
                "correct_answer": "B",
                "explanation": "A safe state means the system can allocate resources to each thread up to its maximum requirement in some safe order, avoiding deadlock.",
                "question_type": "MCQ",
                "marks": 1.0
            },
            {
                "question_text": "Why does Paging not suffer from External Fragmentation?",
                "options": [
                    "A) Because pages can be variable in size at runtime",
                    "B) Because physical memory is divided into fixed-size frames that can allocate any free frame to any page",
                    "C) Because the OS moves memory segments constantly",
                    "D) Because virtual memory is smaller than physical RAM"
                ],
                "correct_answer": "B",
                "explanation": "Any page can be mapped to any free physical frame, eliminating non-contiguous unusable holes between allocations (external fragmentation).",
                "question_type": "MCQ",
                "marks": 1.0
            }
        ]
        combined = (specific or []) + bank
        if len(combined) < count:
            while len(combined) < count:
                combined.extend(combined[:count - len(combined)])
        return combined[:count]

    def _extract_pitfalls_from_md(self, md: str) -> List[str]:
        pitfalls = []
        lines = md.split("\n")
        capture = False
        for line in lines:
            if "Pitfall" in line or "Trap" in line:
                capture = True
                continue
            if capture:
                if line.startswith("#"):
                    break
                if line.strip().startswith("-") or line.strip().startswith("*"):
                    clean = re.sub(r"^[\-\*\s]+", "", line).strip()
                    if clean:
                        pitfalls.append(clean)
        return pitfalls[:4] if pitfalls else ["Verify base cases in derivations", "Distinguish starvation from deadlock"]

    def generate_mastery_content(
        self,
        chapter_name: str,
        subject_name: str,
        pyqs_context: Optional[List[str]] = None,
        book_context: Optional[str] = None,
        topics: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Generates an in-depth, textbook-grounded mastery breakdown in Markdown.
        Integrates excerpts from student uploaded reference books (Hopcroft, Sivanandam, etc.).
        """
        client = self.get_client()
        pyq_snippet = "\n".join(f"- {q}" for q in (pyqs_context or [])[:6])

        parsed_topics = []
        if topics:
            try:
                if str(topics).strip().startswith("["):
                    parsed_topics = json.loads(topics)
                else:
                    parsed_topics = [t.strip() for t in topics.split(",") if t.strip()]
            except Exception:
                parsed_topics = [str(topics).strip()]
        
        topics_formatted = "\n".join(f"  - Subtopic {idx+1}: {t}" for idx, t in enumerate(parsed_topics)) if parsed_topics else (topics or "All core syllabus topics")

        if client:
            book_section = ""
            if book_context and len(book_context.strip()) > 50:
                book_section = f"""
Official College Prescribed Reference Materials (Extracted from Uploaded Books / PPTs):
{book_context}

CRITICAL INSTRUCTION: Fully analyze and synthesize the concepts, formal definitions, algorithms, diagrams, and slide notes from these uploaded Book/PPT excerpts, grounding every explanation strictly in the official {subject_name} syllabus!
"""

            prompt = f"""
You are a distinguished university professor and master tutor creating an exhaustive, neatly structured, in-depth "Mastery Guide" for engineering students studying:
Subject: {subject_name}
Chapter/Module: {chapter_name}

MANDATORY SYLLABUS SUBTOPIC REQUIREMENTS:
The student specifically requires well-organized notes that systematically cover EVERY SINGLE SUBTOPIC in this module without skipping any points.
Here are the official syllabus subtopics for this module:
{topics_formatted}

{book_section}
Past Exam Questions for context:
{pyq_snippet if pyq_snippet else "Standard university syllabus questions"}

Generate a comprehensive, crystal-clear, deep-dive academic textbook guide in GitHub Flavored Markdown.
The notes must be neat, beautifully formatted, easy to read, and exhaustive so the student understands everything before attempting quizzes and past paper questions.

STRUCTURE YOUR NOTES STRICTLY AS FOLLOWS:

# {chapter_name} — Comprehensive Syllabus Mastery
*Curriculum: {subject_name} • University Examination Standard*

## Part 1: Exhaustive Subtopic-by-Subtopic Theory
For EACH of the listed subtopics ({len(parsed_topics) if parsed_topics else "all subtopics"}):
Create a subsection formatted exactly as:
### Subtopic [Index]: [Subtopic Title]
- **Intuition & Mental Model**: Plain English conceptual explanation and real-world analogy.
- **Formal Definition & Architectural Model**: Rigorous definition, state machine, or ASCII/markdown architecture diagram.
- **Derivation / Algorithm / Mechanics**: Step-by-step mathematical formulation using LaTeX notation ($...$ inline, $$...$$ for block equations on separate lines).
- **Worked Example / Trace**: Concrete walkthrough with sample values or protocol sequence.
- **Professor's Exam-Scoring Tip**: Exact points examiners check when grading 5-mark and 10-mark questions.

## Part 2: High-Yield Comparison Tables
Provide 1 or 2 side-by-side Markdown comparison tables contrasting key opposing models/concepts in this module (with columns: Parameter, Option A, Option B, Exam Significance).

## Part 3: University Past Exam Questions & Full-Mark Model Answers
Provide 3-4 high-probability university examination questions (both 5-mark definition/distinction and 10-mark comprehensive design/derivation questions).
Format each as:
**Q: [Question text with marks indicator, e.g. (10 Marks)]**
**Model Answer:** Detailed step-by-step solution formatted for maximum university marks.

## Part 4: Examiner's Pitfalls & Common Traps
List 3-5 frequent misconceptions, invalid assumptions, or exam pitfalls where students lose marks in this module.

## Part 5: 60-Second Flash Memory Hooks & Mnemonics
Provide quick acronyms, mental hooks, and a summary formula sheet for last-minute exam day revision.

Important Formatting Rules:
- Do NOT include any emojis or decorative Unicode pictograph symbols anywhere in the notes; use clean plain headings and bold text only.
- Math Rendering: Use LaTeX notation strictly ($formula$ for inline math, $$formula$$ on its own line for block math). Never use \\( \\) or \\[ \\].
- Formatting: Use bolding, clean bullet points, tables, and blockquotes for high readability.
- Comprehensiveness: Exhaustive depth covering every single subtopic (1800 to 3000+ words).
"""
            try:
                response = client.models.generate_content(
                    model="gemini-2.5-flash",
                    contents=prompt,
                )
                md = response.text.strip()
                pitfalls = self._extract_pitfalls_from_md(md)
                formulas = self._extract_formulas_from_md(md)
                return {
                    "unified_md": md,
                    "pitfalls": pitfalls,
                    "formulas": formulas,
                }
            except Exception as e:
                print(f"[GeminiService] Mastery content error: {e}. Falling back to template.")

        fallback = self._fallback_gemini_summary(chapter_name, subject_name, topics=topics)
        return {
            "unified_md": fallback["summary_md"],
            "pitfalls": fallback["pitfalls"],
            "formulas": fallback["formulas"],
        }

    def _extract_formulas_from_md(self, md: str) -> List[str]:
        """Extract LaTeX formulas from markdown content."""
        formulas = []
        # Match $$ ... $$ block math
        block = re.findall(r'\$\$(.*?)\$\$', md, re.DOTALL)
        for f in block[:4]:
            clean = f.strip().replace('\n', ' ')
            if clean and len(clean) < 200:
                formulas.append(clean)
        # Match $ ... $ inline math (short ones only — likely formulas)
        inline = re.findall(r'\$([^$]{5,80})\$', md)
        for f in inline[:3]:
            if f.strip() not in formulas:
                formulas.append(f.strip())
        return formulas[:6] if formulas else [f"Core equations for {md[:30]}..."]


gemini_service = GeminiService()
