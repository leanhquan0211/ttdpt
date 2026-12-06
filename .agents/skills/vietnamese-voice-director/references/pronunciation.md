# Pronunciation and display text

Write the term correctly in `displayText`. Use `speechText` to carry auditioned changes for the installed model only. Record the exact substitution in `pronunciationOverrides`; keep it out of the subtitles. Test inside a full sentence, because surrounding Vietnamese, capitalization and punctuation affect what a bilingual model does.

Keep words such as “camera” in their original spelling if they already work. For OBS Studio, preserve the English word *Studio* in one piece so the /st/ onset and the long stressed /uː/ can stay together. Audition the initials and proper names separately in the sense of comparing another full cue, then use the chosen localized form. For NGINX, build from the vendor’s *engine X*. For initials such as HLS and SRT, establish whether they are spelled in context and then test aliases without commas between their letters.

Never pass placeholders like `[pause]`, XML/SSML or literal annotations as speech just because another tool understands them. For ASR, compare to expected spoken words using a documented normalization for a specific alias, and inspect discrepancies in context.

Sources [Cambridge *studio*](https://dictionary.cambridge.org/pronunciation/english/studio) · [NGINX name](https://blog.nginx.org/about/the-nginx-name) · [OBS Project](https://obsproject.com/) · [Deck pronunciation guidance](https://github.com/AgentSkillDeck/skills/blob/0bbe7483dcbb5eecece4c0bc1890cd0f9c10c91b/plugins/audio/skills/deck-script/reference/writing-for-the-ear.md), Apache-2.0.
