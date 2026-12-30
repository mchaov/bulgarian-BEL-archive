# Classifying Bulgarian language and literature tasks

Read the whole question with its passage, illustrations, instructions and grading evidence. Record the skills the pupil must demonstrate in `skills`. Choose one `responseType` for what the pupil submits. The [assessment](editorial-guidelines.md#record-grading-evidence) belongs to the appearance and describes how a reader can check that submission.

For example, [grade 3 task 3 from Аз съм българче](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=2) asks for a synonym of an underlined word in the story on page 1. It uses `["reading", "vocabulary"]` and `"choice"`. The [key on page 5](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=5) gives one letter. A question asking for evidence from the same story can share the reading skill and require a short answer assessed by a person.

## Skills

Use at least one ID from the [skills catalog](../catalog/classifications.json). Add each substantive skill once. The catalog has no special primary slot. Include a second skill when the prompt or scoring guidance requires it. Ordinary reading of instructions and writing down a choice are incidental.

| ID | Bulgarian catalog name | When to use it |
| --- | --- | --- |
| `reading` | Четене с разбиране | Find details, infer a motive or connect information across passages. Include the passage when it supplies the evidence. |
| `phonetics` | Звукове, букви и срички | Identify sounds, letter–sound relationships, vowel groups, stress or syllable boundaries. |
| `spelling` | Правопис | Supply or justify a spelling, check a doubtful letter or decide where a word can break across lines. |
| `punctuation` | Пунктуация | Place a punctuation mark, find an error in its placement or apply a sentence-boundary criterion. |
| `vocabulary` | Лексика и значение на думите | Determine meaning in context, choose a synonym, distinguish homonyms or use specified vocabulary. |
| `word-formation` | Словообразуване | Identify a root, prefix or suffix, form a related word or compare word families. |
| `morphology` | Морфология | Identify a part of speech, grammatical feature or form, such as a verb’s person and number. |
| `syntax` | Синтаксис | Determine the function or order of words, distinguish sentence types or examine clause relationships. |
| `editing` | Редактиране | Repair supplied text. Add the specific skills required to make the corrections. |
| `literature` | Литературни произведения и автори | Use knowledge of works, authors, quotations or literary context. A passage used only to practise spelling needs the spelling tag alone. |
| `characters` | Литературни герои | Recognize a speaker, trace a character’s actions or compare roles in two works. |
| `genres` | Литературни жанрове | Identify or compare literary genres, including matching works to genres. |
| `devices` | Изразни средства | Identify or explain imagery, figures of speech or another expressive device. |
| `interpretation` | Интерпретация и аргументация | Explain significance, support an inference or defend a reading with evidence. |
| `retelling` | Преразказ | Reconstruct a source narrative under requirements such as brevity or point of view. Preserve any reading and timing instructions. |
| `writing` | Създаване на текст | Compose an original text, argument or developed response. A blank for a grammatical term calls for the relevant language skill. |

## Response types

Use the [response catalog](../catalog/response-types.json). A grid can require marking, completion or matching. Decide from the instruction and what the pupil must do with the grid. A task with several parts keeps its printed position. Choose the response that best describes the complete submission and preserve each part’s requirements in the statement.

| ID | Bulgarian catalog name | Expected action |
| --- | --- | --- |
| `choice` | Избор на отговор | Select from labeled options. Preserve their order and original labels, including Cyrillic letters. Supply at least two choices. |
| `matching` | Свързване | Pair items from supplied sets. Keep both sets, their labels and the direction of the match. |
| `completion` | Попълване | Supply missing letters, words or table entries in an existing structure. Keep the blanks and headings. |
| `ordering` | Подреждане | Rearrange the supplied units. Preserve the starting order and any limits on permissible changes. |
| `correction` | Поправяне на грешки | Repair existing errors. Distinguish a list of corrected words from a complete rewrite in the statement. |
| `marking` | Отбелязване | Mark, underline, circle or colour items on the supplied material. Include the relevant image or shared material. |
| `short` | Кратък свободен отговор | Give a concise answer, example, explanation or requested set of details in the pupil’s own words. |
| `extended` | Разширен свободен отговор | Produce a developed response, retelling, essay or story. Keep length, title, viewpoint and other constraints. |

## Work through difficult cases

| Source | Classification | What else to retain |
| --- | --- | --- |
| [ASB grade 3, task 7](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=2) | `reading`, `characters` · `short` | [The guide](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=5) accepts several ways the character seeks attention. Keep the requirement for two examples and let a reader assess paraphrases. |
| [ASB grade 3, task 24](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=4) | `editing`, `spelling` · `correction` | Keep all errors in the prompt. The pupil supplies only the corrected words. |
| [ASB grade 3, task 25](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=4) | `writing`, `vocabulary`, `punctuation` · `extended` | The [nine criteria](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=7) include use of supporting words and sentence boundaries. Preserve the two pictures and guiding questions. |
| [LYUB grade 2, task 12](https://12eb4234-485a-f966-005b-9883c552e5bf.filesusr.com/ugd/817b84_57e01977901d4814b4c2a358ad4449b7.pdf#page=6) | `syntax`, `spelling` · `ordering` | The [key](https://12eb4234-485a-f966-005b-9883c552e5bf.filesusr.com/ugd/817b84_ce59fa314a304401910dc81e9271de99.pdf#page=2) gives marks for correct ordering and writing. It supplies no model sentences. |
| [LYUB grade 2, tasks 15–16](https://12eb4234-485a-f966-005b-9883c552e5bf.filesusr.com/ugd/817b84_57e01977901d4814b4c2a358ad4449b7.pdf#page=7) | Both use `completion`. Task 15 concerns spelling. Task 16 also needs reading and vocabulary. | Task 16 uses the words produced at 15. Set `dependsOn` to `["15"]` on its appearance. Keep the discrepancy in the task 15 key visible. |
| [LYUB grade 7, task 19](https://12eb4234-485a-f966-005b-9883c552e5bf.filesusr.com/ugd/817b84_57e01977901d4814b4c2a358ad4449b7.pdf#page=29) | `literature`, `interpretation`, `devices`, `writing` · `short` | Preserve the verse lines and the requested three or four sentences. The [key](https://12eb4234-485a-f966-005b-9883c552e5bf.filesusr.com/ugd/817b84_ce59fa314a304401910dc81e9271de99.pdf#page=7) lists interpretive cues for a reader. |
| [LYUB grade 11, task 11](https://12eb4234-485a-f966-005b-9883c552e5bf.filesusr.com/ugd/817b84_57e01977901d4814b4c2a358ad4449b7.pdf#page=51) | `literature`, `characters` · `completion` | The instruction requests an author while the table and [key](https://12eb4234-485a-f966-005b-9883c552e5bf.filesusr.com/ugd/817b84_ce59fa314a304401910dc81e9271de99.pdf#page=12) use a title. Record the conflict and require human assessment. |

## Keep the context with the task

Use `materialIds` for a passage or visual shared across questions. Use `dependsOn` for an earlier position on the same paper whose answer the pupil needs. A shared text by itself creates no answer dependency. Preserve the complete alternate `presentation` when a repeated task changes its wording, choices, images, referenced materials or response format. Reconsider the identity if the assessed skill itself changes.

Check labels and the effective presentation against the page before assigning `assessment.correctChoice`. A short response can have a precise keyed answer, and a marked grid can require judgement when the key conflicts with the instruction. Classify the task even if its key consists only of a heading. Explain the missing evidence separately.

See the [data model](data-model.md) for relationships, the [source guide](sources-and-attribution.md) for page references and the [survey](../research/survey.md) for further examples.
