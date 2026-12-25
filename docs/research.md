# Deep Research Agent

**Manuscript by N Padmashri, Balavinayagam K, Balavishvas M and Dev Anand E**  
Department of Artificial Intelligence and Data Science, Dr. N.G.P. Institute of Technology, Coimbatore, India

## Research question

How can a research assistant split a broad question into smaller tasks while keeping the final claims traceable to their sources?

## Design described in the paper

The manuscript describes a stateful LangGraph workflow. Consider a student asking how parallel retrieval affects research time.

1. **Clarification.** Decide whether “research time” means retrieval alone or the full time to a finished report.
2. **Brief.** Specify the comparison, the source requirements and the expected output.
3. **Supervision.** Assign separate tasks for sequential retrieval, parallel retrieval and possible confounding factors.
4. **Evidence gathering.** Researchers work concurrently and condense their findings. Keep the source and relevant passage with each note.
5. **Synthesis.** Combine the notes into a cited report. Flag comparisons where the workload or hardware differs.

The paper discusses selecting different models for different roles. The [repository architecture](../README.md#system-architecture) describes the implementation separately. The proposed graph and provider combinations should not be assumed to ship in every build.

## What the code checks

[Watch the offline example](DeepResearchAgent.mp4). The [synthesizer](../backend/agent/synthesizer.py) checks evidence identifiers and numeric agreement. A matching percentage can still describe the wrong population or outcome. Read the cited passage before relying on it.

## Evaluation plan

The manuscript proposes measurements. It does not establish a measured speedup or a verified accuracy score.

| Question | Measurement |
| --- | --- |
| Are claims supported? | Have reviewers label each factual claim against its cited passage. Report supported claims divided by all factual claims. |
| Does parallelism help? | Use identical queries, models and source budgets for sequential and parallel runs. Record elapsed time to the final report and failures. |
| What does a run cost? | Record input and output tokens by model and stage. Apply the rates for the date of the run. |

For reproducibility, keep the commit, configuration, date and query set with each result. Exclude credentials and private queries.

## Suggested citation

N. Padmashri, K. Balavinayagam, M. Balavishvas, and E. Dev Anand, “Deep Research Agent,” research manuscript, Dr. N.G.P. Institute of Technology, Coimbatore, India.

This page summarizes the supplied manuscript. The original PDF is not redistributed here.
