# Neuron Machine Learning — A-to-Z Knowledge and Model Creation

Source: the Instagram page **@neuron.machinelearning** ("Neuron | Learn Machine Learning"). All slide content below is paraphrased in our own words, with credit to the creator. Formulas, code fragments, numbers and labels are kept exactly. This is an internal research note for Logic Intelligence Technologies (LIT) and Logic Super Intelligence (Logic SI). It is not for public pages.

Prepared 23 December 2026 (Asia/Kolkata).

---

## 1. Coverage and verification statement

Read this first. It says exactly what was and was not extracted.

| Measure | Result |
|---|---|
| Profile reached | Yes, logged in as the founder's own account, read-only, on 23 Dec 2026. 88.5K followers |
| Total post count on profile | **293** |
| Grid items listed | **293 of 293**, from 7 Oct 2026 (oldest) to 22 Dec 2026 (newest). The two items at the top are probably pinned |
| Inventory count reconciled | 293 listed = 293 on the profile. No duplicate links |
| Posts by type | 170 photo or carousel posts, 123 reels |
| Captions read | **293 of 293**, from each post's public page description. Captions are paraphrased below, never copied |
| Deep-extracted, every slide | **2 carousels, 21 slides**: #39 (9 slides) and #34 (12 slides), from the founder's phone screenshots |
| Other carousels | Caption only. Their slide counts were **not** verified |
| Reels watched in full | 0. All 123 reels are covered by caption only |
| Gated or call-to-action items | 134 captions ask for a comment keyword, a DM, the link in bio or the e-book. **None were followed** and nothing gated was obtained |
| Near-duplicate captions | 5 pairs, probably reposts: #99/#135, #164/#170, #188/#198, #209/#280, #256/#284 |
| Interactions made | None. No likes, comments, follows, saves, shares or messages |

**What this covers:** every post is listed with its link, type, date, likes, comments and topic, and every caption was read. Only 2 carousels were read slide by slide. **It does not cover** the slides of the other carousels or the video content of any reel, so formulas and numbers that appear only on slides or in videos are missing.

Topic labels in §4 were assigned automatically by counting topic keywords in each caption, then spot-checked. A few are imprecise: for example #208 is a meme, but it is labelled "History of AI".

---

## 2. How to read this file

- **Shows** means what the slide visibly contains, paraphrased.
- **Claims** means what the creator states but we did not reproduce.
- **Verified** means we recomputed it. `training/neuron/verify_carousels.py` runs all 19 checks, and all 19 pass.
- **Correction** means a value or framing that is loose, rounded or misleading.
- **Logic SI** means how the item helps LIT build its own models and agents.

---

## 3. Profile record

| Field | Value (23 Dec 2026, read-only) |
|---|---|
| Username | neuron.machinelearning |
| Display name | Neuron · Learn Machine Learning |
| Followers / following | 88.5K / 2 (23 Dec 2026) |
| Bio substance | Teaches machine learning and data science from first principles. Offers an e-book and a practice playground |
| Bio links | payhip.com/b/DIPMX (e-book store) plus 2 more (not expanded) |
| Author named on e-book | Ahmet Duyar |
| Visual style | Dark or warm-paper backgrounds, orange accent, condensed bold headings, monospace labels, "NEURON." wordmark, small source line at the foot of each slide |
| Method | Claude in Chrome, logged in as the founder's account, page read and scrolled only; each post's public page fetched for its caption |
| Limitation | Reels not watched; carousel slides read for 2 posts only |

---

## 4. Complete post inventory

Grid order, newest first, as the profile returned it (#1 and #2 are probably pinned). Likes and comments are a snapshot from 23 Dec 2026 and will change. The "Earlier no." column maps the numbers used in §6 to this list.

| # | Link | Type | Date (2026) | Likes | Comments | Topic | Deep status | Earlier no. |
|---|---|---|---|---|---|---|---|---|
| 1 | instagram.com/p/Dg-nZZ6iCJt/ | Post | Dec 15 | 222 | 36 | Training: backprop & optimisers | Caption read |  |
| 2 | instagram.com/p/DgXBLfSiFaK/ | Post | Nov 30 | 198 | 13 | Training: backprop & optimisers | Caption read |  |
| 3 | instagram.com/reel/DhQYOerIkQK/ | Reel | Dec 22 | 13K | 96 | Maths & statistics | Caption read |  |
| 4 | instagram.com/p/DhQTEDooMEM/ | Post | Dec 22 | 565 | 7 | Transformers & LLMs | Caption read |  |
| 5 | instagram.com/p/DhPz6DUCECE/ | Post | Dec 22 | 788 | 14 | Neurons & the brain | Caption read |  |
| 6 | instagram.com/reel/DhPyzOLo2XR/ | Reel | Dec 22 | 316 | 27 | Built from scratch (projects) | Caption read |  |
| 7 | instagram.com/p/DhOBTtei1HW/ | Post | Dec 21 | 3,197 | 31 | AI news & culture | Caption read |  |
| 8 | instagram.com/reel/DhNNUw8IxWd/ | Reel | Dec 21 | 427 | 14 | Neurons & the brain | Caption read |  |
| 9 | instagram.com/reel/DhNHLNdIGIl/ | Reel | Dec 21 | 384 | 10 | Training: backprop & optimisers | Caption read |  |
| 10 | instagram.com/p/DhNFhDRiMnr/ | Post | Dec 21 | 256 | 19 | Learning roadmaps | Caption read |  |
| 11 | instagram.com/reel/DhIdRvNo7ni/ | Reel | Dec 19 | 783 | 5 | Transformers & LLMs | Caption read |  |
| 12 | instagram.com/p/DhF1p9SCPYK/ | Post | Dec 18 | 185 | 61 | Learning roadmaps | Caption read |  |
| 13 | instagram.com/reel/DhFt5_hoga_/ | Reel | Dec 18 | 9,168 | 56 | Neurons & the brain | Caption read |  |
| 14 | instagram.com/p/DhDvM-6iPKX/ | Post | Dec 17 | 917 | 102 | Learning roadmaps | Caption read |  |
| 15 | instagram.com/reel/DhDQew9oG5r/ | Reel | Dec 17 | 22K | 448 | Training: backprop & optimisers | Caption read | old 13 |
| 16 | instagram.com/reel/DhC-yQKo4S4/ | Reel | Dec 17 | 419 | 12 | Training: backprop & optimisers | Caption read |  |
| 17 | instagram.com/reel/DhA_bo2IBqt/ | Reel | Dec 16 | 689 | 6 | Neurons & the brain | Caption read |  |
| 18 | instagram.com/reel/DhA0tVlIWhX/ | Reel | Dec 16 | 2,307 | 20 | Neurons & the brain | Caption read | old 14 |
| 19 | instagram.com/p/DhAg8LkI3bV/ | Post | Dec 16 | 513 | 4 | Transformers & LLMs | Caption read |  |
| 20 | instagram.com/reel/DhAbZs3IzxY/ | Reel | Dec 16 | 866 | 7 | Neurons & the brain | Caption read |  |
| 21 | instagram.com/reel/Dg-OcpWISWE/ | Reel | Dec 15 | 1,338 | 23 | Neurons & the brain | Caption read |  |
| 22 | instagram.com/p/Dg-HvPlIGtD/ | Post | Dec 15 | 606 | 6 | Neurons & the brain | Caption read |  |
| 23 | instagram.com/reel/Dg907lqI-Ue/ | Reel | Dec 15 | 21K | 136 | Training: backprop & optimisers | Caption read | old 17 |
| 24 | instagram.com/p/Dg8IBlAo_32/ | Post | Dec 14 | 280 | 7 | Built from scratch (projects) | Caption read |  |
| 25 | instagram.com/p/Dg74DJQiNgK/ | Post | Dec 14 | 701 | 46 | Learning roadmaps | Caption read |  |
| 26 | instagram.com/reel/Dg7nLrSohyI/ | Reel | Dec 14 | 16K | 178 | Neurons & the brain | Caption read |  |
| 27 | instagram.com/reel/Dg7jHmgo-41/ | Reel | Dec 14 | 596 | 18 | Training: backprop & optimisers | Caption read |  |
| 28 | instagram.com/p/Dg7TgrOIfQI/ | Post | Dec 14 | 23K | 65 | Maths & statistics | Caption read |  |
| 29 | instagram.com/p/Dg5hn2hCBju/ | Post | Dec 13 | 851 | 31 | Vision & CNNs | Caption read |  |
| 30 | instagram.com/reel/Dgzjtyioji3/ | Reel | Dec 11 | 739 | 45 | Training: backprop & optimisers | Caption read |  |
| 31 | instagram.com/p/Dg437qGIE-Q/ | Post | Dec 13 | 397 | 17 | Built from scratch (projects) | Caption read |  |
| 32 | instagram.com/p/Dg2hfoqCOAd/ | Post | Dec 12 | 528 | 61 | Maths & statistics | Caption read |  |
| 33 | instagram.com/reel/Dg2Na80IrEj/ | Reel | Dec 12 | 415 | 23 | Built from scratch (projects) | Caption read |  |
| 34 | instagram.com/p/Dg2KXhaCNHp/ | Post | Dec 12 | 758 | 36 | Training: backprop & optimisers | **Complete (12/12 slides)** | old 15 |
| 35 | instagram.com/p/Dgzu3KVIFzN/ | Post | Dec 11 | 6,457 | 20 | Training: backprop & optimisers | Caption read |  |
| 36 | instagram.com/reel/DgzjmbxoBVl/ | Reel | Dec 11 | 870 | 62 | Training: backprop & optimisers | Caption read |  |
| 37 | instagram.com/p/DgxbpQrowtA/ | Post | Dec 10 | 1,970 | 48 | Transformers & LLMs | Caption read |  |
| 38 | instagram.com/p/DgxXDo3omIb/ | Post | Dec 10 | 1,970 | 141 | Maths & statistics | Caption read |  |
| 39 | instagram.com/p/Dgw_LggiDn3/ | Post | Dec 10 | 682 | 15 | Neurons & the brain | **Complete (9/9 slides)** | old 16 |
| 40 | instagram.com/p/DgvZKtzoIdH/ | Post | Dec 9 | 4,507 | 110 | History of AI | Caption read |  |
| 41 | instagram.com/reel/DgvDuRdOVh3/ | Reel | Dec 9 | 1,435 | 35 | Neurons & the brain | Caption read |  |
| 42 | instagram.com/p/Dgu9_JHCOy5/ | Post | Dec 9 | 1,922 | 142 | Built from scratch (projects) | Caption read |  |
| 43 | instagram.com/p/Dgunp93iEHs/ | Post | Dec 9 | 647 | 149 | Learning roadmaps | Caption read |  |
| 44 | instagram.com/reel/DgsHhE5uZ-a/ | Reel | Dec 8 | 701 | 42 | Training: backprop & optimisers | Caption read |  |
| 45 | instagram.com/p/Dgr_tAXuK1q/ | Post | Dec 8 | 2,156 | 16 | Neurons & the brain | Caption read |  |
| 46 | instagram.com/p/DgrxX6nCBOc/ | Post | Dec 8 | 711 | 64 | Built from scratch (projects) | Caption read |  |
| 47 | instagram.com/reel/Dgpi0NGu_ON/ | Reel | Dec 7 | 2,950 | 178 | Training: backprop & optimisers | Caption read |  |
| 48 | instagram.com/p/DgpQT7HiCfB/ | Post | Dec 7 | 556 | 30 | Generative models | Caption read |  |
| 49 | instagram.com/reel/DgpPt5auyWW/ | Reel | Dec 7 | 191 | 8 | Neurons & the brain | Caption read |  |
| 50 | instagram.com/p/DgnSBahuzvG/ | Post | Dec 6 | 1,151 | 25 | Transformers & LLMs | Caption read |  |
| 51 | instagram.com/p/Dgm9lq3uace/ | Post | Dec 6 | 2,835 | 26 | Transformers & LLMs | Caption read |  |
| 52 | instagram.com/p/DgmoD2ACJ0V/ | Post | Dec 6 | 407 | 53 | Generative models | Caption read |  |
| 53 | instagram.com/reel/Dgk7IDuOIAc/ | Reel | Dec 5 | 5,908 | 117 | Training: backprop & optimisers | Caption read |  |
| 54 | instagram.com/p/DgkYdGguVAl/ | Post | Dec 5 | 4,916 | 91 | Transformers & LLMs | Caption read |  |
| 55 | instagram.com/p/DgiK7NxiJaR/ | Post | Dec 4 | 1,523 | 129 | Built from scratch (projects) | Caption read |  |
| 56 | instagram.com/p/DghqMkUuSI_/ | Post | Dec 4 | 4,140 | 10 | Transformers & LLMs | Caption read |  |
| 57 | instagram.com/reel/DgfWWkruqBx/ | Reel | Dec 3 | 34K | 176 | Training: backprop & optimisers | Caption read |  |
| 58 | instagram.com/reel/DgfANngIvFN/ | Reel | Dec 3 | 987 | 17 | Built from scratch (projects) | Caption read |  |
| 59 | instagram.com/p/Dgeym9_OqP-/ | Post | Dec 3 | 2,515 | 57 | Training: backprop & optimisers | Caption read |  |
| 60 | instagram.com/p/DgdchikCDw6/ | Post | Dec 2 | 3,711 | 44 | Built from scratch (projects) | Caption read |  |
| 61 | instagram.com/p/Dgc79NFI-3_/ | Post | Dec 2 | 6,297 | 19 | Built from scratch (projects) | Caption read |  |
| 62 | instagram.com/p/DgckU3DoK1C/ | Post | Dec 2 | 813 | 25 | Training: backprop & optimisers | Caption read |  |
| 63 | instagram.com/p/DgcXfr7CCZg/ | Post | Dec 2 | 1,094 | 29 | Neurons & the brain | Caption read |  |
| 64 | instagram.com/reel/DgcPhKoo60_/ | Reel | Dec 2 | 9,772 | 80 | Training: backprop & optimisers | Caption read |  |
| 65 | instagram.com/p/DgamV4ZCB8Z/ | Post | Dec 1 | 1,030 | 50 | Generative models | Caption read |  |
| 66 | instagram.com/p/DgaMBgxCJOz/ | Post | Dec 1 | 1,737 | 61 | Neurons & the brain | Caption read |  |
| 67 | instagram.com/p/DgaHSe_iEV9/ | Post | Dec 1 | 401 | 27 | Vision & CNNs | Caption read |  |
| 68 | instagram.com/reel/DgYGBbkohVL/ | Reel | Nov 30 | 993 | 10 | Training: backprop & optimisers | Caption read |  |
| 69 | instagram.com/p/DgXSFlNojQO/ | Post | Nov 30 | 539 | 0 | Transformers & LLMs | Caption read |  |
| 70 | instagram.com/p/DgW9TisCKaQ/ | Post | Nov 30 | 398 | 48 | Transformers & LLMs | Caption read |  |
| 71 | instagram.com/reel/DgW88c0on24/ | Reel | Nov 30 | 597 | 29 | Built from scratch (projects) | Caption read |  |
| 72 | instagram.com/p/DgVcPDaCJ3X/ | Post | Nov 29 | 1,596 | 103 | Transformers & LLMs | Caption read |  |
| 73 | instagram.com/p/DgU6HERI-de/ | Post | Nov 29 | 21K | 315 | Transformers & LLMs | Caption read |  |
| 74 | instagram.com/p/DgUqMH0iCQU/ | Post | Nov 29 | 487 | 34 | Training: backprop & optimisers | Caption read |  |
| 75 | instagram.com/reel/DgUnpWboK26/ | Reel | Nov 29 | 828 | 52 | Transformers & LLMs | Caption read |  |
| 76 | instagram.com/p/DgTJQomiLRV/ | Post | Nov 28 | 510 | 38 | Training: backprop & optimisers | Caption read |  |
| 77 | instagram.com/p/DgSlY__IzUz/ | Post | Nov 28 | 1,806 | 15 | Neurons & the brain | Caption read |  |
| 78 | instagram.com/reel/DgSccpnIdkp/ | Reel | Nov 28 | 7,308 | 36 | Transformers & LLMs | Caption read |  |
| 79 | instagram.com/p/DgSJabQCPBO/ | Post | Nov 28 | 307 | 12 | Training: backprop & optimisers | Caption read |  |
| 80 | instagram.com/p/DgSIOkOCI3f/ | Post | Nov 28 | 1,186 | 22 | Other | Caption read |  |
| 81 | instagram.com/p/DgRue_HCBLA/ | Post | Nov 27 | 2,413 | 174 | Transformers & LLMs | Caption read |  |
| 82 | instagram.com/p/DgQNIX0oncC/ | Post | Nov 27 | 14K | 156 | Transformers & LLMs | Caption read |  |
| 83 | instagram.com/reel/DgPmUTqoiGY/ | Reel | Nov 27 | 608 | 12 | Generative models | Caption read |  |
| 84 | instagram.com/p/DgPVogIiGzx/ | Post | Nov 27 | 390 | 12 | Neurons & the brain | Caption read |  |
| 85 | instagram.com/reel/DgNpvFDIHRQ/ | Reel | Nov 26 | 21K | 106 | Training: backprop & optimisers | Caption read |  |
| 86 | instagram.com/p/DgNJFj4CKZp/ | Post | Nov 26 | 3,321 | 401 | Training: backprop & optimisers | Caption read |  |
| 87 | instagram.com/p/DgMzwB2iGq4/ | Post | Nov 26 | 560 | 7 | Other | Caption read |  |
| 88 | instagram.com/p/DgMnmpWIl3w/ | Post | Nov 25 | 906 | 12 | Neurons & the brain | Caption read |  |
| 89 | instagram.com/p/DgLJAyrIBzH/ | Post | Nov 25 | 1,682 | 11 | Training: backprop & optimisers | Caption read |  |
| 90 | instagram.com/p/DgKoFgQiDxg/ | Post | Nov 25 | 246 | 9 | Maths & statistics | Caption read |  |
| 91 | instagram.com/p/DgKhfcPIZpr/ | Post | Nov 25 | 1,572 | 11 | Maths & statistics | Caption read |  |
| 92 | instagram.com/reel/DgKPTApIriW/ | Reel | Nov 25 | 557 | 13 | Neurons & the brain | Caption read |  |
| 93 | instagram.com/p/DgKI6fJCPJa/ | Post | Nov 25 | 533 | 8 | Neurons & the brain | Caption read |  |
| 94 | instagram.com/p/DgJ6pFvCGFZ/ | Post | Nov 24 | 1,613 | 49 | Transformers & LLMs | Caption read |  |
| 95 | instagram.com/p/DgIJWjNCDVx/ | Post | Nov 24 | 1,198 | 202 | Built from scratch (projects) | Caption read |  |
| 96 | instagram.com/reel/DgH5UqtIqXa/ | Reel | Nov 24 | 553 | 15 | Neurons & the brain | Caption read |  |
| 97 | instagram.com/p/DgHnwwQiOkg/ | Post | Nov 24 | 1,178 | 103 | Built from scratch (projects) | Caption read |  |
| 98 | instagram.com/p/DgHg_WzozuN/ | Post | Nov 24 | 2,488 | 15 | Generative models | Caption read |  |
| 99 | instagram.com/p/DgFx_IwCImS/ | Post | Nov 23 | 4,355 | 82 | Neurons & the brain | Caption read |  |
| 100 | instagram.com/p/DgFW8cyIpPu/ | Post | Nov 23 | 2,490 | 14 | Other | Caption read |  |
| 101 | instagram.com/reel/DgFAamjIV2T/ | Reel | Nov 23 | 527 | 49 | Training: backprop & optimisers | Caption read |  |
| 102 | instagram.com/p/DgEykmJIepf/ | Post | Nov 22 | 364 | 1 | Training: backprop & optimisers | Caption read |  |
| 103 | instagram.com/reel/DgExYMOoBzy/ | Reel | Nov 22 | 396 | 24 | Built from scratch (projects) | Caption read |  |
| 104 | instagram.com/reel/DgDOqRtoSvp/ | Reel | Nov 22 | 983 | 19 | Other | Caption read |  |
| 105 | instagram.com/p/DgDHc2GiFa7/ | Post | Nov 22 | 432 | 28 | Learning roadmaps | Caption read |  |
| 106 | instagram.com/reel/DgCrNS_o-a5/ | Reel | Nov 22 | 249 | 124 | Transformers & LLMs | Caption read |  |
| 107 | instagram.com/reel/DgCeKYUI5TK/ | Reel | Nov 22 | 392 | 11 | Neurons & the brain | Caption read |  |
| 108 | instagram.com/p/DgCbVLviFC9/ | Post | Nov 22 | 854 | 18 | Neurons & the brain | Caption read |  |
| 109 | instagram.com/p/DgBR72tCPL3/ | Post | Nov 21 | 509 | 11 | Training: backprop & optimisers | Caption read |  |
| 110 | instagram.com/p/DgA68BaiFtH/ | Post | Nov 21 | 314 | 7 | Built from scratch (projects) | Caption read |  |
| 111 | instagram.com/p/DgAHRquiM_7/ | Post | Nov 21 | 271 | 24 | Transformers & LLMs | Caption read |  |
| 112 | instagram.com/reel/Df_9I5MIDI7/ | Reel | Nov 21 | 875 | 16 | Neurons & the brain | Caption read |  |
| 113 | instagram.com/p/Df-krnWiFwi/ | Post | Nov 20 | 4,009 | 292 | Built from scratch (projects) | Caption read |  |
| 114 | instagram.com/reel/Df9cshZIqGB/ | Reel | Nov 20 | 1,219 | 55 | Built from scratch (projects) | Caption read |  |
| 115 | instagram.com/p/Df5JeEeIC8b/ | Post | Nov 18 | 60 | 11 | Neurons & the brain | Caption read |  |
| 116 | instagram.com/p/Df41qhUCHdI/ | Post | Nov 18 | 436 | 6 | Training: backprop & optimisers | Caption read |  |
| 117 | instagram.com/p/Df4CPp_CE83/ | Post | Nov 18 | 922 | 124 | Built from scratch (projects) | Caption read |  |
| 118 | instagram.com/reel/Df1qhSLo6TX/ | Reel | Nov 17 | 1,035 | 42 | Built from scratch (projects) | Caption read |  |
| 119 | instagram.com/p/Df2bDuoiPxK/ | Post | Nov 17 | 1,404 | 24 | Training: backprop & optimisers | Caption read |  |
| 120 | instagram.com/reel/Df1zMf4oNbj/ | Reel | Nov 17 | 951 | 16 | Training: backprop & optimisers | Caption read |  |
| 121 | instagram.com/p/Df1mQ_iiLiD/ | Post | Nov 17 | 574 | 27 | Vision & CNNs | Caption read |  |
| 122 | instagram.com/p/DfzoAkNCGKp/ | Post | Nov 16 | 901 | 75 | Transformers & LLMs | Caption read |  |
| 123 | instagram.com/p/DfzKFQCCD0w/ | Post | Nov 16 | 322 | 39 | Neurons & the brain | Caption read |  |
| 124 | instagram.com/p/DfyvvA2COvQ/ | Post | Nov 15 | 3,504 | 172 | Generative models | Caption read |  |
| 125 | instagram.com/p/DfwukGLiPV7/ | Post | Nov 15 | 1,708 | 63 | Neurons & the brain | Caption read |  |
| 126 | instagram.com/p/DfwlghzCM4Q/ | Post | Nov 15 | 66 | 8 | Built from scratch (projects) | Caption read |  |
| 127 | instagram.com/p/DfuQnEYiFRx/ | Post | Nov 14 | 890 | 35 | Maths & statistics | Caption read |  |
| 128 | instagram.com/p/Dfti42tiHxa/ | Post | Nov 13 | 3,695 | 58 | Built from scratch (projects) | Caption read |  |
| 129 | instagram.com/reel/Dfrbdv3IQgU/ | Reel | Nov 13 | 491 | 6 | Neurons & the brain | Caption read |  |
| 130 | instagram.com/p/DfrGpRIiDbQ/ | Post | Nov 12 | 468 | 14 | Training: backprop & optimisers | Caption read |  |
| 131 | instagram.com/p/DfpesBKiI9V/ | Post | Nov 12 | 2,146 | 31 | Neurons & the brain | Caption read |  |
| 132 | instagram.com/p/DfowdSMiPzc/ | Post | Nov 12 | 3,896 | 355 | Maths & statistics | Caption read |  |
| 133 | instagram.com/p/DfmUVDBCDj3/ | Post | Nov 11 | 19K | 176 | Neurons & the brain | Caption read |  |
| 134 | instagram.com/p/Dfl-22_sWuB/ | Post | Nov 10 | 5,719 | 17 | Training: backprop & optimisers | Caption read |  |
| 135 | instagram.com/p/DfkTVRiCAG9/ | Post | Nov 10 | 4,348 | 57 | Built from scratch (projects) | Caption read; repeat of #99 |  |
| 136 | instagram.com/reel/DfkCGVLI73W/ | Reel | Nov 10 | 450 | 23 | Built from scratch (projects) | Caption read |  |
| 137 | instagram.com/p/DfjkvmqiIvx/ | Post | Nov 10 | 739 | 16 | Training: backprop & optimisers | Caption read |  |
| 138 | instagram.com/p/DfjbcNMCKZN/ | Post | Nov 10 | 1,156 | 67 | Learning roadmaps | Caption read |  |
| 139 | instagram.com/p/Dfh7sNIiKjM/ | Post | Nov 9 | 341 | 14 | Maths & statistics | Caption read |  |
| 140 | instagram.com/p/Dfhra2kiJLR/ | Post | Nov 9 | 132 | 13 | Neurons & the brain | Caption read |  |
| 141 | instagram.com/p/DfhOlNkCF5B/ | Post | Nov 9 | 1,117 | 26 | Transformers & LLMs | Caption read |  |
| 142 | instagram.com/p/Dfg40swiPeu/ | Post | Nov 9 | 409 | 15 | Built from scratch (projects) | Caption read |  |
| 143 | instagram.com/reel/Dfgo6kyoNSQ/ | Reel | Nov 8 | 239 | 9 | Training: backprop & optimisers | Caption read |  |
| 144 | instagram.com/p/DfcaN-8CHbs/ | Post | Nov 7 | 20K | 368 | Neurons & the brain | Caption read |  |
| 145 | instagram.com/reel/DfbyCTIo6sU/ | Reel | Nov 7 | 651 | 39 | Built from scratch (projects) | Caption read |  |
| 146 | instagram.com/p/DfbtXMLCI-y/ | Post | Nov 7 | 2,201 | 46 | Built from scratch (projects) | Caption read |  |
| 147 | instagram.com/p/DfaI9TxiDeI/ | Post | Nov 6 | 678 | 89 | Transformers & LLMs | Caption read |  |
| 148 | instagram.com/reel/DfZjDfdok6_/ | Reel | Nov 6 | 1,916 | 8 | Training: backprop & optimisers | Caption read |  |
| 149 | instagram.com/p/DfZgfUkiFlv/ | Post | Nov 6 | 717 | 76 | Training: backprop & optimisers | Caption read |  |
| 150 | instagram.com/p/DfXU6t4CHhr/ | Post | Nov 5 | 257 | 146 | Neurons & the brain | Caption read |  |
| 151 | instagram.com/p/DfWwd0EiPWy/ | Post | Nov 5 | 400 | 69 | Maths & statistics | Caption read |  |
| 152 | instagram.com/reel/DfWjGbLIAmy/ | Reel | Nov 4 | 4,730 | 23 | Neurons & the brain | Caption read |  |
| 153 | instagram.com/p/DfWf0D6iKgA/ | Post | Nov 4 | 218 | 19 | Vision & CNNs | Caption read |  |
| 154 | instagram.com/p/DfU0Fl_iAJU/ | Post | Nov 4 | 166 | 3 | Built from scratch (projects) | Caption read |  |
| 155 | instagram.com/p/DfUw4RTI8Ip/ | Post | Nov 4 | 2,412 | 49 | Transformers & LLMs | Caption read |  |
| 156 | instagram.com/p/DfUuTPHCDp9/ | Post | Nov 4 | 72 | 0 | Built from scratch (projects) | Caption read |  |
| 157 | instagram.com/p/DfUL-CeCOKA/ | Post | Nov 4 | 729 | 83 | Training: backprop & optimisers | Caption read |  |
| 158 | instagram.com/p/DfT6NLVoSh5/ | Post | Nov 3 | 651 | 4 | Built from scratch (projects) | Caption read |  |
| 159 | instagram.com/reel/DfSsSQ3oxvH/ | Reel | Nov 3 | 287 | 22 | Neurons & the brain | Caption read |  |
| 160 | instagram.com/p/DfSi7ywIDUa/ | Post | Nov 3 | 636 | 2 | Vision & CNNs | Caption read |  |
| 161 | instagram.com/reel/DfSbjjyoplY/ | Reel | Nov 3 | 197 | 1 | Training: backprop & optimisers | Caption read |  |
| 162 | instagram.com/p/DfRmMGlIgc7/ | Post | Nov 3 | 490 | 5 | Transformers & LLMs | Caption read |  |
| 163 | instagram.com/reel/DfLAhp2I3HR/ | Reel | Oct 31 | 278 | 10 | Maths & statistics | Caption read |  |
| 164 | instagram.com/reel/DfPBOeCId4W/ | Reel | Nov 2 | 1,020 | 40 | Neurons & the brain | Caption read |  |
| 165 | instagram.com/p/DfRXtu7I4rB/ | Post | Nov 2 | 763 | 5 | Training: backprop & optimisers | Caption read |  |
| 166 | instagram.com/p/DfROJ2siOnH/ | Post | Nov 2 | 204 | 2 | Maths & statistics | Caption read |  |
| 167 | instagram.com/p/DfRGKYDCB0w/ | Post | Nov 2 | 355 | 12 | Built from scratch (projects) | Caption read |  |
| 168 | instagram.com/p/DfP-m3iiOGS/ | Post | Nov 2 | 305 | 42 | Built from scratch (projects) | Caption read |  |
| 169 | instagram.com/p/DfPkz_LCJqk/ | Post | Nov 2 | 774 | 47 | Other | Caption read |  |
| 170 | instagram.com/reel/DfPBTVtoF50/ | Reel | Nov 2 | 329 | 31 | Neurons & the brain | Caption read; repeat of #164 |  |
| 171 | instagram.com/reel/DfO86sCIism/ | Reel | Nov 2 | 403 | 11 | Transformers & LLMs | Caption read |  |
| 172 | instagram.com/p/DfOwiDnCDzc/ | Post | Nov 1 | 899 | 31 | Neurons & the brain | Caption read |  |
| 173 | instagram.com/reel/DfOr7-ToQx-/ | Reel | Nov 1 | 332 | 13 | Maths & statistics | Caption read |  |
| 174 | instagram.com/reel/DfNKbxYoQm_/ | Reel | Nov 1 | 416 | 19 | Training: backprop & optimisers | Caption read |  |
| 175 | instagram.com/p/DfMlBY_CFeN/ | Post | Nov 1 | 607 | 44 | Learning roadmaps | Caption read |  |
| 176 | instagram.com/reel/DfMkD7uotAM/ | Reel | Nov 1 | 369 | 9 | Training: backprop & optimisers | Caption read |  |
| 177 | instagram.com/p/DfMj3JCiDn2/ | Post | Nov 1 | 804 | 46 | Learning roadmaps | Caption read |  |
| 178 | instagram.com/p/DfKeZhQCLau/ | Post | Oct 31 | 530 | 21 | Transformers & LLMs | Caption read |  |
| 179 | instagram.com/reel/DfKLIfToVXr/ | Reel | Oct 31 | 253 | 15 | Training: backprop & optimisers | Caption read |  |
| 180 | instagram.com/p/DfKCOtyiM22/ | Post | Oct 31 | 637 | 89 | Built from scratch (projects) | Caption read |  |
| 181 | instagram.com/p/DfJ6FjGiMNu/ | Post | Oct 31 | 410 | 1 | Training: backprop & optimisers | Caption read |  |
| 182 | instagram.com/p/DfJ4tCiiAEp/ | Post | Oct 31 | 247 | 15 | Built from scratch (projects) | Caption read |  |
| 183 | instagram.com/reel/DfIQKuRoPx6/ | Reel | Oct 30 | 845 | 20 | Neurons & the brain | Caption read |  |
| 184 | instagram.com/reel/DfIFhoaoE8I/ | Reel | Oct 30 | 3,960 | 148 | Built from scratch (projects) | Caption read |  |
| 185 | instagram.com/p/DfIAjK9CGMt/ | Post | Oct 30 | 352 | 67 | Built from scratch (projects) | Caption read |  |
| 186 | instagram.com/p/DfHzJrwiG4q/ | Post | Oct 30 | 1,447 | 336 | Training: backprop & optimisers | Caption read |  |
| 187 | instagram.com/reel/DfHXO6VIhwa/ | Reel | Oct 30 | 536 | 3 | Training: backprop & optimisers | Caption read |  |
| 188 | instagram.com/reel/DfG9TXhIJiu/ | Reel | Oct 29 | 431 | 14 | Other | Caption read |  |
| 189 | instagram.com/p/DfG2KQUiAGh/ | Post | Oct 29 | 433 | 29 | Training: backprop & optimisers | Caption read |  |
| 190 | instagram.com/p/DfFJTzLiPLI/ | Post | Oct 29 | 1,231 | 166 | Training: backprop & optimisers | Caption read |  |
| 191 | instagram.com/p/DfEoAVBiON7/ | Post | Oct 29 | 194 | 8 | Generative models | Caption read |  |
| 192 | instagram.com/p/DfEYoi2oRKj/ | Post | Oct 28 | 1,093 | 7 | Maths & statistics | Caption read |  |
| 193 | instagram.com/p/DfDNRDho5xS/ | Post | Oct 28 | 473 | 2 | Training: backprop & optimisers | Caption read |  |
| 194 | instagram.com/p/DfC0ICuIFt4/ | Post | Oct 28 | 1,475 | 6 | Training: backprop & optimisers | Caption read |  |
| 195 | instagram.com/reel/DfCGZ6iI53-/ | Reel | Oct 28 | 465 | 19 | Other | Caption read |  |
| 196 | instagram.com/p/DfBuuhXCIVO/ | Post | Oct 27 | 1,008 | 58 | Vision & CNNs | Caption read |  |
| 197 | instagram.com/p/DfAi0SkCHtR/ | Post | Oct 27 | 320 | 8 | Built from scratch (projects) | Caption read |  |
| 198 | instagram.com/reel/DfAZp-_IqCr/ | Reel | Oct 27 | 284 | 14 | Other | Caption read; repeat of #188 |  |
| 199 | instagram.com/p/DfATDuUCJ9O/ | Post | Oct 27 | 122 | 0 | Other | Caption read |  |
| 200 | instagram.com/reel/De_s22jotWa/ | Reel | Oct 27 | 456 | 20 | Training: backprop & optimisers | Caption read |  |
| 201 | instagram.com/p/De_hqjhiLZn/ | Post | Oct 27 | 106 | 23 | Learning roadmaps | Caption read |  |
| 202 | instagram.com/reel/De91HDFIfim/ | Reel | Oct 26 | 358 | 17 | Built from scratch (projects) | Caption read |  |
| 203 | instagram.com/p/De9wEJ4iA-8/ | Post | Oct 26 | 325 | 31 | Built from scratch (projects) | Caption read |  |
| 204 | instagram.com/reel/De9dcHMIb-D/ | Reel | Oct 26 | 338 | 5 | Neurons & the brain | Caption read |  |
| 205 | instagram.com/p/De9ROEKCEUn/ | Post | Oct 26 | 2,071 | 39 | Neurons & the brain | Caption read |  |
| 206 | instagram.com/reel/De9Gfaeo04A/ | Reel | Oct 26 | 571 | 2 | Maths & statistics | Caption read |  |
| 207 | instagram.com/p/De7NdikiAZv/ | Post | Oct 25 | 381 | 11 | Vision & CNNs | Caption read |  |
| 208 | instagram.com/p/De6-FvWI1nH/ | Post | Oct 25 | 6,390 | 35 | History of AI | Caption read |  |
| 209 | instagram.com/p/De6u2GBImIT/ | Post | Oct 25 | 726 | 10 | Training: backprop & optimisers | Caption read |  |
| 210 | instagram.com/p/De6so6TiFGk/ | Post | Oct 25 | 85 | 5 | Training: backprop & optimisers | Caption read |  |
| 211 | instagram.com/p/De48KISiFD9/ | Post | Oct 24 | 3,281 | 59 | Neurons & the brain | Caption read |  |
| 212 | instagram.com/p/De4ILgDiNyu/ | Post | Oct 24 | 953 | 92 | Built from scratch (projects) | Caption read |  |
| 213 | instagram.com/reel/De4FQ_HIlHr/ | Reel | Oct 24 | 114 | 3 | Other | Caption read |  |
| 214 | instagram.com/reel/De4Cpz9oGVc/ | Reel | Oct 24 | 327 | 6 | Neurons & the brain | Caption read |  |
| 215 | instagram.com/reel/De2luHlo6Fs/ | Reel | Oct 23 | 510 | 6 | Training: backprop & optimisers | Caption read |  |
| 216 | instagram.com/reel/De0_lzroqI5/ | Reel | Oct 23 | 1,098 | 9 | Neurons & the brain | Caption read |  |
| 217 | instagram.com/p/De06oNkiGTs/ | Post | Oct 22 | 66 | 4 | Built from scratch (projects) | Caption read |  |
| 218 | instagram.com/reel/DezFU_2IIxU/ | Reel | Oct 22 | 3,649 | 28 | Training: backprop & optimisers | Caption read |  |
| 219 | instagram.com/p/DeyqZurITR-/ | Post | Oct 22 | 369 | 8 | Training: backprop & optimisers | Caption read |  |
| 220 | instagram.com/p/DeybQI6I8gW/ | Post | Oct 22 | 422 | 9 | Maths & statistics | Caption read |  |
| 221 | instagram.com/p/DewvKgRoFRv/ | Post | Oct 21 | 1,975 | 4 | Neurons & the brain | Caption read |  |
| 222 | instagram.com/p/Dewg18LiFEw/ | Post | Oct 21 | 98 | 8 | Learning roadmaps | Caption read |  |
| 223 | instagram.com/p/Dev2MKTCPxu/ | Post | Oct 21 | 76 | 0 | Maths & statistics | Caption read |  |
| 224 | instagram.com/reel/DevsykNol12/ | Reel | Oct 20 | 467 | 11 | Neurons & the brain | Caption read |  |
| 225 | instagram.com/reel/Deuf6V6oLD8/ | Reel | Oct 20 | 341 | 17 | Built from scratch (projects) | Caption read |  |
| 226 | instagram.com/p/Det-knICDVe/ | Post | Oct 20 | 700 | 144 | Built from scratch (projects) | Caption read |  |
| 227 | instagram.com/p/DetLvaeCMn0/ | Post | Oct 19 | 297 | 25 | Neurons & the brain | Caption read |  |
| 228 | instagram.com/reel/DesSEnqI0tk/ | Reel | Oct 19 | 424 | 28 | Built from scratch (projects) | Caption read |  |
| 229 | instagram.com/reel/Derz_uNoyCl/ | Reel | Oct 19 | 457 | 35 | Maths & statistics | Caption read |  |
| 230 | instagram.com/p/DerzqqviEq4/ | Post | Oct 19 | 148 | 3 | Training: backprop & optimisers | Caption read |  |
| 231 | instagram.com/p/DerkjO3iCzc/ | Post | Oct 19 | 144 | 3 | Built from scratch (projects) | Caption read |  |
| 232 | instagram.com/reel/DerOLxFoAIu/ | Reel | Oct 19 | 181 | 2 | Training: backprop & optimisers | Caption read |  |
| 233 | instagram.com/reel/DerNpoJompd/ | Reel | Oct 19 | 142 | 2 | Built from scratch (projects) | Caption read |  |
| 234 | instagram.com/reel/DerMRuGIezu/ | Reel | Oct 19 | 122 | 3 | Neurons & the brain | Caption read |  |
| 235 | instagram.com/reel/DerJnq8IKF4/ | Reel | Oct 19 | 183 | 3 | Neurons & the brain | Caption read |  |
| 236 | instagram.com/reel/Deqq73FIgkt/ | Reel | Oct 18 | 1,276 | 58 | Built from scratch (projects) | Caption read |  |
| 237 | instagram.com/p/Depd2_6iP81/ | Post | Oct 18 | 106 | 18 | Transformers & LLMs | Caption read |  |
| 238 | instagram.com/p/DepEbR-iNnY/ | Post | Oct 18 | 203 | 3 | Training: backprop & optimisers | Caption read |  |
| 239 | instagram.com/reel/Deo5vSxIfKg/ | Reel | Oct 18 | 289 | 10 | Neurons & the brain | Caption read |  |
| 240 | instagram.com/reel/Deom910o0zF/ | Reel | Oct 18 | 350 | 8 | Neurons & the brain | Caption read |  |
| 241 | instagram.com/p/DeodghxI9QE/ | Post | Oct 18 | 440 | 0 | Built from scratch (projects) | Caption read |  |
| 242 | instagram.com/reel/DeoLWUeIc1x/ | Reel | Oct 18 | 179 | 6 | Built from scratch (projects) | Caption read |  |
| 243 | instagram.com/reel/DeoJvUoIi8V/ | Reel | Oct 18 | 194 | 5 | Built from scratch (projects) | Caption read |  |
| 244 | instagram.com/reel/Dem2WydoJbv/ | Reel | Oct 17 | 251 | 17 | Learning roadmaps | Caption read |  |
| 245 | instagram.com/p/DemiGkpCPOa/ | Post | Oct 17 | 120 | 6 | Built from scratch (projects) | Caption read |  |
| 246 | instagram.com/reel/DemVZWQIKPf/ | Reel | Oct 17 | 210 | 6 | Transformers & LLMs | Caption read |  |
| 247 | instagram.com/reel/DeljvbKIhQ-/ | Reel | Oct 17 | 7,402 | 164 | Maths & statistics | Caption read |  |
| 248 | instagram.com/p/DekbX1eiGLn/ | Post | Oct 16 | 254 | 10 | Maths & statistics | Caption read |  |
| 249 | instagram.com/reel/DekDr_nIzvR/ | Reel | Oct 16 | 204 | 7 | Built from scratch (projects) | Caption read |  |
| 250 | instagram.com/p/DejgPXfiEvk/ | Post | Oct 16 | 206 | 8 | Neurons & the brain | Caption read |  |
| 251 | instagram.com/p/DejSYdxIvhX/ | Post | Oct 16 | 3,809 | 36 | Vision & CNNs | Caption read |  |
| 252 | instagram.com/p/DejNuY5Idty/ | Post | Oct 16 | 322 | 1 | Training: backprop & optimisers | Caption read |  |
| 253 | instagram.com/reel/DeiuPZJI_jt/ | Reel | Oct 15 | 111 | 1 | Transformers & LLMs | Caption read |  |
| 254 | instagram.com/reel/DehdUUNowHM/ | Reel | Oct 15 | 143 | 0 | Transformers & LLMs | Caption read |  |
| 255 | instagram.com/p/Deg_xbDIAOt/ | Post | Oct 15 | 815 | 5 | Maths & statistics | Caption read |  |
| 256 | instagram.com/reel/DegQUODIjVo/ | Reel | Oct 14 | 497 | 3 | Built from scratch (projects) | Caption read |  |
| 257 | instagram.com/reel/DegO4Iho_gx/ | Reel | Oct 14 | 191 | 0 | Built from scratch (projects) | Caption read |  |
| 258 | instagram.com/reel/DegK_29IP-M/ | Reel | Oct 14 | 118 | 0 | Training: backprop & optimisers | Caption read |  |
| 259 | instagram.com/p/DegFp34iI8Q/ | Post | Oct 14 | 377 | 9 | Maths & statistics | Caption read |  |
| 260 | instagram.com/p/DeedXW4o7Ny/ | Post | Oct 14 | 1,658 | 7 | Vision & CNNs | Caption read |  |
| 261 | instagram.com/reel/Dedo1jTowRj/ | Reel | Oct 13 | 200 | 0 | Built from scratch (projects) | Caption read |  |
| 262 | instagram.com/reel/DedhDYTs0oc/ | Reel | Oct 13 | 433 | 11 | Built from scratch (projects) | Caption read |  |
| 263 | instagram.com/reel/Deb7B8sI2WP/ | Reel | Oct 13 | 375 | 5 | Training: backprop & optimisers | Caption read |  |
| 264 | instagram.com/reel/DebcYtWILW7/ | Reel | Oct 13 | 567 | 8 | Built from scratch (projects) | Caption read |  |
| 265 | instagram.com/p/DeZCkpPiJ-O/ | Post | Oct 12 | 340 | 13 | Built from scratch (projects) | Caption read |  |
| 266 | instagram.com/reel/DeYzZkkItbW/ | Reel | Oct 12 | 554 | 13 | Training: backprop & optimisers | Caption read |  |
| 267 | instagram.com/p/DeYba-ICKsC/ | Post | Oct 11 | 151 | 0 | Built from scratch (projects) | Caption read |  |
| 268 | instagram.com/reel/DeYXMwjISjV/ | Reel | Oct 11 | 1,125 | 29 | Built from scratch (projects) | Caption read |  |
| 269 | instagram.com/p/DeXDG2QiHRe/ | Post | Oct 11 | 352 | 1 | Maths & statistics | Caption read |  |
| 270 | instagram.com/reel/DeWjfRlIrmR/ | Reel | Oct 11 | 548 | 4 | Training: backprop & optimisers | Caption read |  |
| 271 | instagram.com/reel/DeWOspyIzO4/ | Reel | Oct 11 | 742 | 3 | Built from scratch (projects) | Caption read |  |
| 272 | instagram.com/reel/DeWMjVvoYZ0/ | Reel | Oct 11 | 1,817 | 4 | Built from scratch (projects) | Caption read |  |
| 273 | instagram.com/reel/DeWLDTusQLR/ | Reel | Oct 11 | 359 | 1 | Built from scratch (projects) | Caption read |  |
| 274 | instagram.com/p/DeUoYfqCCRD/ | Post | Oct 10 | 943 | 19 | Built from scratch (projects) | Caption read |  |
| 275 | instagram.com/p/DeUULjBoeGm/ | Post | Oct 10 | 274 | 5 | Vision & CNNs | Caption read |  |
| 276 | instagram.com/reel/DeTz-CCoVKm/ | Reel | Oct 10 | 392 | 2 | Vision & CNNs | Caption read |  |
| 277 | instagram.com/reel/DeTg5TfId6l/ | Reel | Oct 10 | 3,071 | 7 | Built from scratch (projects) | Caption read |  |
| 278 | instagram.com/reel/DeTgfEfIzn-/ | Reel | Oct 10 | 338 | 3 | Neurons & the brain | Caption read |  |
| 279 | instagram.com/reel/DeSLZK9oUky/ | Reel | Oct 9 | 1,298 | 7 | Neurons & the brain | Caption read |  |
| 280 | instagram.com/p/DeRrU-7I_an/ | Post | Oct 9 | 3,727 | 38 | Training: backprop & optimisers | Caption read; repeat of #209 |  |
| 281 | instagram.com/reel/DeRNXXMoH--/ | Reel | Oct 9 | 8,727 | 23 | Neurons & the brain | Caption read |  |
| 282 | instagram.com/reel/DeRKkzYoudO/ | Reel | Oct 9 | 163 | 0 | Transformers & LLMs | Caption read |  |
| 283 | instagram.com/reel/DeQum2VoWNb/ | Reel | Oct 8 | 705 | 4 | Training: backprop & optimisers | Caption read |  |
| 284 | instagram.com/reel/DeQuUyPo8pR/ | Reel | Oct 8 | 28K | 181 | Built from scratch (projects) | Caption read; repeat of #256 |  |
| 285 | instagram.com/reel/DePKLH8otCO/ | Reel | Oct 8 | 2,153 | 15 | Neurons & the brain | Caption read |  |
| 286 | instagram.com/reel/DeOngHptjQl/ | Reel | Oct 8 | 15K | 40 | Neurons & the brain | Caption read |  |
| 287 | instagram.com/reel/DeOIa4Iozxo/ | Reel | Oct 7 | 240 | 0 | Other | Caption read |  |
| 288 | instagram.com/reel/DeOINmVoUIf/ | Reel | Oct 7 | 307 | 0 | Maths & statistics | Caption read |  |
| 289 | instagram.com/reel/DeOH_7NoCyD/ | Reel | Oct 7 | 870 | 1 | Other | Caption read |  |
| 290 | instagram.com/reel/DeOGjvzI7Y6/ | Reel | Oct 7 | 513 | 1 | Learning roadmaps | Caption read |  |
| 291 | instagram.com/reel/DeM8itcoifS/ | Reel | Oct 7 | 212 | 0 | Transformers & LLMs | Caption read |  |
| 292 | instagram.com/reel/DeMd7x-oyKl/ | Reel | Oct 7 | 1,075 | 2 | Training: backprop & optimisers | Caption read |  |
| 293 | instagram.com/reel/DeMLlA6oEXP/ | Reel | Oct 7 | 291 | 1 | Neurons & the brain | Caption read |  |

---

## 5. Topic map

| Topic | Posts | Main ideas (paraphrased) |
|---|---|---|
| Training: backprop & optimisers | 67 | Learning starts from random weights: forward pass, loss, backpropagation, then a gradient step, repeated. Adam, learning rates, loss curves and gradient descent worked by hand. Posters of the core equations (#23, #9) |
| Built from scratch (projects) | 65 | Networks written in plain NumPy and trained on real data: 8×8 handwritten digits (#284), breast-cancer tumours (#33), diabetes progression (#24), clothing photos (#44), NASA Kepler signals (#5, #6). Lists of projects worth building. A recurring point: on small tabular data a linear model often beats a deep one (#31) |
| Neurons & the brain | 59 | The biological neuron against the artificial one (#26, #39). Leaky integrate-and-fire spiking (#17). Visual-cortex orientation cells as the first CNN (#18). Live animations of networks growing. Memes about dropout and dead ReLUs (#22) |
| Transformers & LLMs | 32 | y = wx + b as the basic building block (#73). Attention: every token scores every other, softmax turns the scores into weights, and the output is a weighted sum (#82). How the next word is sampled (#38). The papers behind modern AI (#81). A critique of thin API-wrapper startups (#69) |
| Maths & statistics | 24 | The four maths pillars: linear algebra, calculus, probability and statistics (#32). Statistics behind the losses: expectation gives MSE, maximum likelihood gives cross-entropy (#48, #49). Symbol glossaries (#78, #68). Softmax intuition (#91) |
| Learning roadmaps | 13 | Learning plans of 15 and 30 days (#10, #14), 6-stage roadmaps (#138, #70) and a short ordered list of courses (#177) |
| Other | 12 | Gradient boosting on tabular competitions (#100), R packages (#80), physics side projects (#104) and plain-language explainers of algorithms (#289) |
| Vision & CNNs | 11 | Convolution filters that learn edges and textures (#260). Backpropagation through a convolution by hand (#67). Single-page algorithm cheat sheets (#251, #196) |
| Generative models | 7 | Bias and variance (#98). Diffusion as gradual noise removal. Project lists that include generative models (#124, #65) |
| History of AI | 2 | Linear regression from 1805 as the root of today's models (#40). One meme (#208) |
| AI news & culture | 1 | A story about AI agents that, by the creator's account, drifted off their assigned task (#7). This is a creator claim, not independently verified |

**Gaps in the page**: tokenisation, embeddings, pre-training data, instruction tuning, RLHF/DPO, LoRA, RAG, memory, tools/MCP, agents, evaluation, safety and serving. They get little or no coverage in the captions. Sections 9–13 fill them from primary sources.

---

## 6. Post-by-post deep extraction

### Post #39 (earlier no. 16) — "What is Deep Learning, and how does it actually work?" (carousel, 9 slides)

- URL: https://www.instagram.com/p/Dgw_LggiDn3/ (the link supplied opens at slide 9)
- Date: 10 December 2026
- Engagement in the founder's screenshot: 15 comments, 46 reposts (likes hidden)
- Caption opening: "Everyone talks about deep…" (truncated; the full caption was not visible)
- Recurring code file name: `neural_field.py`

#### Slide 1 — cover
- **Shows:** the title in large type, with "DEEP" in orange. A glowing biological neuron is labelled: dendrites collect signals, the soma adds them up, and the axon fires if the total is enough. Beside it, a small artificial network: 5 inputs, 6 hidden and 4 outputs, with dotted links.
- **Formulas:** `a = σ(wᵀx + b)`, labelled "artificial, same idea, in code"; and `w ← w − η ∂L/∂w`.
- **Result card:** "VAL ACCURACY · REAL RUN 58% → 100%", "84 neurons · 33 training steps".
- **Footer:** "REAL RUNS · CODE INCLUDED · SWIPE".

#### Slide 2 — "01 · The idea: stolen from your brain"
- **Shows:** a real-neuron illustration next to a diagram of one artificial neuron:
  - x₁ = 0.5 with w₁ = 1.2, and x₂ = 0.8 with w₂ = −0.4;
  - bias b = 0.1;
  - the node computes Σ then σ, and outputs 0.594.
- **Text substance:** the brain has about 86 billion neurons. Each one sums its incoming signals and fires only if the total is large enough, and an artificial neuron copies that with numbers.
- **Formula:** `a = σ(0.6 − 0.32 + 0.1) = σ(0.38) = 0.594`
- **Code (one_neuron.py):**
  ```python
  x = np.array([0.5, 0.8]); w = np.array([1.2, -0.4]); b = 0.1
  z = w @ x + b            # 0.38: weighted sum + bias
  a = 1 / (1 + np.exp(-z)) # 0.594: how strongly it "fires"
  ```
- **Footer:** a weight says how much each input matters; the bias says how easily the neuron fires.
- **Verified:** z = 0.38 and σ(0.38) = 0.5939. Both match.
- **Correction:** "86 billion" is the commonly cited estimate (Azevedo et al., 2009), not an exact count. Real neurons are far more complex than a weighted sum (spike timing, dendritic computation), so this is an analogy, not a copy.

#### Slide 3 — "02 · Why 'deep': deep = many layers, that's literally it"
- **Shows:** a 6-column grid of activation maps from a trained network ("real run, 6 hidden layers"):
  - layer 1 neurons react to straight edges;
  - layers 2–5 combine lines into curves;
  - layer 6 outlines a whole ring.
- **Code (forward pass):**
  ```python
  for i, (w, b) in enumerate(zip(W, B)):
      z = A[-1] @ w + b                                          # weighted sum + bias
      A.append(np.tanh(z) if i < len(W) - 1 else softmax(z))
  ```
- **Footer:** "84 neurons · 1,141 weights · tanh · trained on 504 points".
- **Verified:** 504 = 720 − 216, which matches slide 7.
- **Not verifiable:** the layer widths are not shown. More than 18,000 six-hidden-layer layouts give exactly 84 neurons and 1,141 parameters, for example 2-4-4-22-12-20-21-1, so the numbers are consistent but the exact layout is unknown.
- **Correction:** "deep = many layers" is the definition, but depth only helps with the right activations, initialisation and optimisation. Very deep plain tanh stacks train poorly without them.

#### Slide 4 — "03 · Learning, step 1: first, measure how wrong it is"
- **Shows:** a chart of loss against the probability given to the correct answer:
  - 2.303 at "confident + wrong";
  - 0.693 at "coin flip";
  - 0.105 at "confident + right".
- **Formula:** `L = −log p_correct`
- **Text substance:** the untrained network started at a loss of 0.689, almost exactly the coin-flip value of 0.693.
- **Code:**
  ```python
  P = forward(W, B, X)[-1]                       # probabilities per class
  loss = -np.log(P[tr, y[tr]] + 1e-12).mean()    # cross-entropy
  ```
- **Footer:** "cross-entropy loss · values computed, not estimated".
- **Verified:** −ln 0.1 = 2.3026, −ln 0.5 = 0.6931, −ln 0.9 = 0.1054.
- **Logic SI:** this is exactly the loss logic-nano is trained on. The perplexity reported in our training logs is e^loss.

#### Slide 5 — "04 · Learning, step 2: send the blame backwards"
- **Shows:** a forward chain: x = 2, then z = w·x = 6, then L = (z−10)² = 16. Backward arrows show ∂L/∂z = 2(z−10) = −8 and ∂z/∂w = x = 2.
- **Formula:** `∂L/∂w = ∂L/∂z · ∂z/∂w = (−8)·2 = −16`
- **Text substance:** with input 2, weight 3 and target 10, the output is 6 and the loss is 16. The negative gradient says increasing w lowers the loss.
- **Code (backward pass through tanh):**
  ```python
  for i in reversed(range(len(W))):
      gW, gB = A[i].T @ d / len(y), d.sum(0) / len(y)
      d = (d @ W[i].T) * (1 - A[i] ** 2)
  ```
- **Verified:** all four numbers.
- **Correction:** the slide's "the loss falls 16× as fast" is loose wording. The gradient −16 means that near w = 3, a small increase δ in w lowers the loss by about 16δ.

#### Slide 6 — "05 · Learning, step 3: finally, take one step downhill"
- **Shows:** the loss curve `L(w) = (2w − 10)²` (the same function as slide 5, because x = 2). The point moves from w = 3 (loss 16) to w = 4.6 (loss 0.64).
- **Formula:** `w ← w − η ∂L/∂w = 3 − 0.1·(−16) = 4.6`
- **Cards:**
  - "16 → 0.64: the loss after one single step (target 10, new output 9.2)";
  - "×1,141: our small network does this for every weight, every step".
- **Code:** `W[i] -= lr * adam(gW, 2 * i); B[i] -= lr * adam(gB, 2 * i + 1)  # nudge every weight`
- **Footer:** "Adam = gradient descent with momentum and per-weight step sizes".
- **Verified:** 4.6, 9.2 and 0.64.
- **Correction:** the worked example uses plain gradient descent, but the network's code uses Adam. Both are correct; they are just different update rules.

#### Slide 7 — "06 · Watch it learn: from coin flip to 100%"
- **Shows:** decision maps at steps 1, 10, 20 and 33 for two concentric rings of points, and a validation-accuracy curve.
- **Cards:**
  - 58.3% at step 1 ("barely better than guessing");
  - 36.1% at step 5 ("it gets worse first");
  - 100% at step 33 ("every point it never trained on").
- **Footer:** "real run · 720 points in two rings · 216 held out for validation".
- **Creator claim:** 100% validation accuracy at step 33. This was not reproduced, because the code and data are gated.
- **Correction:**
  - The cover's "58%" rounds 58.3%.
  - Two rings is an easy dataset. 100% on 216 points shows the method works on this toy problem, not that it generalises broadly.
  - The early dip at step 5 is normal: Adam's first steps can overshoot.

#### Slide 8 — "07 · The same recipe, scaled: ChatGPT runs on the same 3 steps"
- **Shows:** a log-scale bar chart of weights:
  - this network: 1,141;
  - AlexNet (2012): ~60 million;
  - GPT-3 (2020): 175 billion.
- **Code:**
  ```python
  for t in range(1, 81):
      b = rng.choice(tr, 96)       # a random mini-batch
      step(W, B, X[b], y[b])       # forward, loss, backprop, update
  ```
- **Sources on slide:** Krizhevsky et al. 2012; Brown et al. 2020.
- **Verified:** AlexNet has about 60M parameters and GPT-3 has 175B.
- **Notes:**
  - The loop runs 80 steps; slide 7 reports reaching 100% by step 33.
  - **Correction:** the core loop (forward, loss, backprop, update) is the same, but ChatGPT also depends on a different architecture (the transformer), trillions of training tokens, distributed training, instruction tuning and preference training (RLHF). "Nothing else changes" is an oversimplification.

#### Slide 9 — "Go deeper: now do it by hand" (call to action)
- **Shows:** the e-book "Machine Learning from First Principles" by Ahmet Duyar, 71 pages with a cheat sheet. Contents:
  - gradient descent, p. 20;
  - logistic regression, pp. 25–26;
  - softmax + cross-entropy, p. 37;
  - backprop by hand, pp. 42–43;
  - first PyTorch network, pp. 47–62.
- **Call to action:** comment the keyword DEEP to receive the e-book link and the carousel's code by DM.
- **Gated / not obtained:** no comment was made.

### Post #34 (earlier no. 15) — "AI wasn't built in Silicon Valley" (carousel, 12 slides), instagram.com/p/Dg2KXhaCNHp/

- Date: 12 December 2026. The shortcode was not captured, because the post comes from the founder's screenshots.
- Engagement in the screenshots: 36 comments, 62 reposts.
- Caption opening: "AI wasn't built in Silicon Valley…" (truncated).
- **Structure:** a cover, nine "minds" slides each with one equation, a summary "stack" slide, and an e-book call to action. Each mind slide has the same parts:
  - "MIND nn · year · place";
  - a portrait;
  - a short biography;
  - "THE TWIST";
  - the equation;
  - "LIVES ON IN →" tags;
  - "NEXT →";
  - a sources line.

| Slide | Person, year | What the slide says (paraphrased) | Equation | "Lives on in" | Sources on slide |
|---|---|---|---|---|---|
| 1 | Cover | Nine people over 254 years, one equation each: a priest, a man shown with the wrong face, a poem counted by hand, a mouse | min Σ(y − ŷ)² badge | — | — |
| 2 | Thomas Bayes, 1763, England (minister, died 1761) | He wrote how to update a belief when evidence arrives but never published it. Richard Price read the essay to the Royal Society in 1763. The only portrait first appeared in a 1936 book and may not show him | P(A∣B) = P(B∣A)P(A)/P(B) | spam filters, naive Bayes, Bayesian ML | Wikipedia; University of York |
| 3 | Adrien-Marie Legendre, 1805, Paris (1752–1833) | He published least squares in 1805 to fit comet orbits. Gauss wrote in 1809 that he had used it since 1795, which started a priority dispute. The "Legendre" portrait in books for 200 years showed a politician with the same name; historians noticed in 2005 | min_{w,b} Σᵢ (yᵢ − w xᵢ − b)² | linear regression, MSE loss | Wikipedia; Pulskamp |
| 4 | Augustin-Louis Cauchy, 1847, Paris (1789–1857) | On 18 Oct 1847 a 3-page note proposed stepping downhill instead of solving equations directly, to make astronomy calculations easier | θ ← θ − η ∇θ L | SGD, momentum, Adam, optimizer.step() | Comptes rendus 1847; Lemaréchal |
| 5 | Andrey Markov, 1913, St Petersburg (1856–1922) | He took the first 20,000 letters of Pushkin's *Eugene Onegin*, removed spaces and punctuation, and counted by hand: 8,638 vowels, 11,362 consonants, and which letter follows which | P(xₜ₊₁∣x₁…xₜ) = P(xₜ₊₁∣xₜ) | next-token prediction, Markov chains, RL | Hayes, *American Scientist*; IEEE Spectrum |
| 6 | Ronald Fisher, 1922, England (1890–1962) | He formalised maximum likelihood; its negative log is the usual classifier loss. In 1936 he published the 150-flower iris dataset (3 species, 4 measurements, collected by Edgar Anderson) | θ̂ = argmax_θ Πᵢ p(xᵢ∣θ) | cross-entropy, logistic regression, load_iris() | Wikipedia; Fisher 1922, 1936 |
| 7 | Claude Shannon, 1948, Bell Labs (1916–2001) | He measured information as entropy in 1948, and in 1950 built Theseus, a mechanical mouse that learned a maze | H(p) = −Σᵢ pᵢ log pᵢ | cross-entropy loss, decision trees, compression | MIT News 2007; MIT Tech Review 2018 |
| 8 | Frank Rosenblatt, 1958, Cornell (1928–1971) | The perceptron learned from its mistakes. A *New York Times* headline in July 1958 read "New Navy Device Learns By Doing". The 1969 book *Perceptrons* was read as proof the idea was a dead end. He died on his 43rd birthday in 1971; about 15 years later, multilayer networks trained with backprop | w ← w + η(y − ŷ)x | every neuron in every network | Wikipedia; Cornell Chronicle |
| 9 | Geoffrey Hinton, 1986, *Nature* (born 1947) | With Rumelhart and Williams he published "Learning representations by back-propagating errors" (1986). Nobel Prize in Physics 2024 with John Hopfield; Turing Award 2018 with Bengio and LeCun | ∂L/∂wᵢⱼ = δⱼ aᵢ | loss.backward(), deep learning | *Nature* 323 (1986); nobelprize.org |
| 10 | "The Eight", 2017, Google | Vaswani, Shazeer, Parmar, Uszkoreit, Jones, Gomez, Kaiser and Polosukhin wrote "Attention Is All You Need" (a nod to the Beatles' song). Their Transformer is the T in GPT. All eight later left Google; by 2023 one had joined OpenAI and the others had founded start-ups | softmax(QKᵀ/√dₖ)V | ChatGPT, Claude, Gemini | arXiv 1706.03762; Wikipedia |
| 11 | The stack, 1763 → 2017 | Read from bottom to top, nine equations: Bayes (belief), Legendre (fitting), Cauchy (training), Markov (next token), Fisher (likelihood), Shannon (loss), Rosenblatt (neuron), Hinton (backprop) and the Eight (attention). Only the top layer came from Silicon Valley | (the nine above) | — | — |
| 12 | E-book call to action | "They needed 254 years. You need 71 pages." Contents: gradient descent p. 20 (Cauchy), ridge regression p. 23 (Legendre plus a penalty), logistic regression pp. 25–26 (Fisher), softmax + cross-entropy p. 37 (Shannon), backprop by hand pp. 42–43 (Hinton et al.), MNIST in PyTorch pp. 47–62 (97.23%). Comment MINDS for the link | — | — | **Gated, not obtained** |

**Verified:**
- 8,638 + 11,362 = 20,000.
- 2017 − 1763 = 254 years.
- Rosenblatt was born on 11 July 1928 and died on 11 July 1971, which is his 43rd birthday.
- Hinton and Hopfield shared the 2024 Nobel Prize in Physics. Bengio, Hinton and LeCun shared the 2018 Turing Award.
- GPT-3 has 175B parameters.

**Corrections:**
- Noam Shazeer rejoined Google in 2024, after the slide's "by 2023" timeframe, so "all 8 left Google" holds only up to 2023.
- The entropy on slide 7 is natural log or log₂ depending on convention. Cross-entropy loss usually uses the natural log.
- The 2017 Transformer was a Google Brain/Research paper, so "only the top layer came out of Silicon Valley" is literally true but also a framing choice. Modern systems also depend on many other contributors, for example LeCun's CNNs and Hochreiter and Schmidhuber's LSTM, who are not on the slides.
- The "97.23% MNIST" figure is the e-book's claim and was not reproduced.

**Logic SI:** these nine equations are the full toolkit of logic-nano:
- next-token prediction (Markov);
- cross-entropy loss (Fisher, Shannon);
- backprop (Hinton);
- Adam, a descendant of Cauchy's gradient descent;
- attention (the Eight).

### Posts #15, #18, #23 (earlier nos. 13, 14, 17) — earlier seed reels (from earlier notes; not re-watched)

- **13 · Backpropagation reel** (DhDQew9oG5r):
  - inputs × weights + bias, then prediction, loss, backprop and gradient descent;
  - a 784 → 128 → 10 network.
  - **Verified:** 784·128 + 128 + 128·10 + 10 = **101,770** parameters.
  - **Claims:** 11% → 97% accuracy on handwritten digits.
  - The 71-page e-book is gated.
- **14 · Visual cortex invented the CNN** (DhA0tVlIWhX):
  - V1 orientation-selective cells and "pinwheel" maps compared with learned 3×3 filters.
  - **Claims:** 589/597 unseen digits correct.
  - **Verified:** 589/597 = 98.66%, shown as 98.7%.
- **17 · 26 equations every model is built from** (Dg907lqI-Ue): linear regression, MSE, gradient descent, sigmoid, Bayes, Euclidean distance, K-means, entropy, Gini, SVM margin, PCA, bias-variance, neuron, ReLU, softmax, cross-entropy, backprop, L2, dropout, Adam, BatchNorm, convolution, RNN, KL divergence, diffusion loss and self-attention.

---

## 7. From one artificial neuron to an AI agent (synthesis)

### 7.1 One neuron
- The formula is `z = Σ wᵢxᵢ + b` and `a = f(z)`.
- The weight wᵢ says how much input i matters; the bias b shifts the threshold.
- **Activations:**
  - sigmoid 1/(1+e⁻ᶻ) gives 0 to 1;
  - tanh gives −1 to 1;
  - ReLU is max(0, z);
  - GELU and SiLU are smooth versions of ReLU used in transformers;
  - softmax eᶻⁱ/Σeᶻʲ turns scores into probabilities.
- **Why non-linearity matters:** without it, layers W₂(W₁x) collapse into one matrix W₂W₁, so depth adds nothing.

### 7.2 Layers and parameter counts
- A layer computes `h = f(Wx + b)`. A dense layer from n inputs to m outputs has n·m + m parameters.
- Examples:
  - 784 → 128 → 10 has 101,770 parameters;
  - logic-nano, LIT's own scratch model, has about 3.7M parameters.

### 7.3 How learning works (the loop on the carousel)
1. Initialise the weights (Xavier/He).
2. Forward pass to get predictions.
3. Loss: MSE for numbers, cross-entropy for classes and tokens.
4. Backward pass: the chain rule gives ∂L/∂w for every weight.
5. Update: SGD (w −= η·g); momentum; Adam/AdamW (per-weight steps plus decoupled weight decay).
6. Check on held-out data; stop early when validation loss rises.

**Practical guards:**
- learning-rate warm-up and cosine decay;
- gradient clipping (norm 1.0);
- dropout and weight decay;
- mixed precision (BF16);
- saving checkpoints so a run can resume.

### 7.4 CNNs
- A small kernel (for example 3×3) slides over the image, producing a feature map.
- Stride and padding set the output size; pooling shrinks it; a head classifies.
- The filters are learned, not hand-written (unlike Sobel). Early filters often look like edge detectors, which is where the V1 analogy comes from.

### 7.5 Transformers
1. Text is split into tokens (BPE), turned into token IDs, then embeddings, plus position information (RoPE).
2. Each layer:
   - projects Q, K, V;
   - computes `softmax(QKᵀ/√dₖ)V` with a causal mask, so a token sees only earlier tokens;
   - applies multi-head or grouped-query attention;
   - then a feed-forward/SwiGLU block, with residuals and RMSNorm.
3. A decoder-only LLM predicts the next token. Generation uses a KV cache, whose memory is ≈ 2 · layers · kv_heads · head_dim · context · bytes.

### 7.6 LLM creation, at three very different scales
| Scale | What it is | LIT status |
|---|---|---|
| Educational scratch model | A few million parameters, trained on our own text on a CPU/GPU in minutes to hours | **Done:** logic-nano (~3.7M) trains weekly from scratch |
| Fine-tuning an open model | LoRA/QLoRA on Qwen3 0.6B–8B or Gemma 3, with a few thousand examples on one GPU | **Done:** Qwen3-1.7B LoRA adapter trained on Kaggle's GPU (23 Dec 2026), stored privately |
| Foundation pre-training | Billions of parameters, trillions of tokens, thousands of GPUs, millions of dollars | Not realistic for LIT now |

### 7.7 What "feeding data to a model" means
| Kind | Changes weights? | Notes |
|---|---|---|
| System prompt, user prompt | No | Context only |
| RAG (retrieved documents) | No | How Logic SI answers from LIT pages and uploaded PDFs |
| Tool results (web search, maps, weather) | No | How Logic SI answers live questions |
| Conversation memory | No | Stored notes, deletable by the user |
| SFT examples (question → answer) | **Yes** | LIT teacher answers, opted-in chats, corrections |
| Preference pairs / thumbs (KTO/DPO) | **Yes** | Needs 50+ ratings; there is 1 so far |
| Continued pre-training corpus | **Yes** | Large raw text; not used yet |
| Evaluation set | No (held out) | Must never be trained on |

**Important consequence:** PDF reading, Google/web search and live facts are **tool and RAG abilities, not weight abilities**. Training teaches the model *how to use* a document or search result well, which is what the curriculum units "Reading documents" and "Web search answers" do. The document or result itself is always supplied at answer time.

---

## 8. Skill curriculum (one unit at a time)

Defined in `src/lib/logic/learning/pure.ts` as `SKILL_CURRICULUM`. The teacher engine is an open model, not Claude. It answers the questions in order, so each unit finishes before the next starts. Progress shows on Admin › AI Lab › Skill curriculum.

1. Neurons and deep learning (from post #39)
2. History of machine learning (from post #34)
3. Places (Coimbatore, Tamil Nadu, temples, hill stations; how to answer when there is no live address data)
4. Food (South Indian dishes, Chettinad cuisine, balanced plates; send medical diet questions to a professional)
5. Colours (RGB/HEX/HSL, colour schemes, contrast for accessibility)
6. Image creation (writing image prompts, aspect ratios, describing images; being honest that Logic writes prompts rather than drawing)
7. Reading documents and PDFs (summarising, extracting items, not inventing missing content, scanned PDFs)
8. Web search answers (recency, citing sources, conflicting results, IST date and time)
9. Coding (Python, JavaScript/TypeScript, SQL, debugging)
10. Maths and reasoning (percentages, probability, interest, algebra)

Each week the auto-learning job writes about 36 teacher answers (6 calls of 6). Downvoted replies get teacher corrections. Opted-in chats are added, but only replies served by Logic's own models (see §11).

---

## 9. Qwen3 and Gemma 3 training plan

### 9.1 Name corrections
- **Qwen3 dense sizes:** 0.6B, 1.7B, 4B, 8B, 14B and 32B. The MoE models are 30B-A3B and 235B-A22B. **There is no "Qwen3-7B"**; use **Qwen3-8B**.
- **Gemma 3 sizes:** 270M, 1B, 4B, 12B and 27B. **There is no "Gemma 3 0.6B"**; use Gemma 3 270M or 1B, or Qwen3-0.6B.

### 9.2 Selection table

Memory figures are estimates for the weights alone. Training needs several times more (gradients, optimiser state, activations). Long contexts add KV-cache memory.

| Model | Params | Context | Modality | Licence | BF16 weights | 4-bit weights | LoRA/QLoRA fit | Logic SI role |
|---|---|---|---|---|---|---|---|---|
| Qwen3-0.6B | 0.6B | 32K | Text | Apache 2.0 | ~1.2 GB | ~0.4 GB | Easy (Kaggle's no-cost T4) | Router, classifier, CPU serving |
| Qwen3-1.7B | 1.7B | 32K | Text | Apache 2.0 | ~3.4 GB | ~1.1 GB | Easy (**trained 23 Dec**) | Fast assistant |
| Qwen3-4B | 4B | 32K (longer with YaRN) | Text | Apache 2.0 | ~8 GB | ~2.5 GB | QLoRA on a T4/P100 | Main small Logic model |
| Qwen3-8B | 8B | 32K (longer with YaRN) | Text | Apache 2.0 | ~16 GB | ~5 GB | QLoRA, tight on a no-cost GPU | Reasoning and coding |
| Gemma 3 270M | 0.27B | 32K | Text | Gemma Terms | ~0.5 GB | ~0.2 GB | Easy | Tiny router, on-device |
| Gemma 3 1B | 1B | 32K | Text | Gemma Terms | ~2 GB | ~0.7 GB | Easy | Fast assistant |
| Gemma 3 4B | 4B | 128K | Text + image | Gemma Terms | ~8 GB | ~2.6 GB | QLoRA | Vision-capable small model |
| Gemma 3 12B | 12B | 128K | Text + image | Gemma Terms | ~24 GB | ~7 GB | Needs a paid GPU | Stronger multimodal |

**Licences:**
- Qwen3 was released under Apache 2.0; check each checkpoint's model card.
- Gemma 3 uses the Gemma Terms of Use and the Prohibited Use Policy. Commercial use is allowed. A derivative must ship a NOTICE file ("Gemma is provided under and subject to the Gemma Terms of Use found at ai.google.dev/gemma/terms"), and modified files must be marked.

### 9.3 Ladder for Logic SI
1. Router or classifier: Qwen3-0.6B or Gemma 3 270M.
2. Fast assistant: Qwen3-1.7B (adapter already trained).
3. Main small model: Qwen3-4B, the default GPU workflow option.
4. Reasoning and coding: Qwen3-8B.
5. Teacher: the current hosted open engines (GPT-OSS 120B/20B), used within their Apache 2.0 terms.
6. Agent runtime: model + RAG + memory + tools/MCP + approval gates + evaluation, which Logic SI already has on the website.

**Rule:** a self-hosted Logic model replaces a hosted engine **only after** it beats that engine on the held-out evaluation set. The weekly job already enforces this with "Compare with best".

### 9.4 Training methods compared
| Method | Changes weights | Data | Compute | Use for |
|---|---|---|---|---|
| Prompting | No | None | None | Behaviour, style |
| RAG | No | Documents | Low | Facts that change (prices, pages) |
| LoRA / QLoRA | Small adapters | 1K–50K examples | One GPU | Voice, format, LIT knowledge |
| Full SFT | All | 10K+ | Several GPUs | Bigger behaviour changes |
| Continued pre-training | All | 100M+ tokens | Large | New language or domain depth |
| DPO / KTO | Adapters or all | Preference pairs or thumbs | One GPU | Matching what users prefer |
| Distillation | All | Teacher outputs | Medium | Only from teachers whose licence allows it |
| Quantisation (GGUF/AWQ) | Compresses | None | Low | Cheap CPU serving |

---

## 10. What other assistants can do (capability landscape)

Sources: public announcements known up to mid-2026. Capabilities change fast, so check before quoting any of this publicly. "Unverified" means we could not confirm the product exists as named.

| System | Maker | Open weights? | Notable abilities | Note for Logic SI |
|---|---|---|---|---|
| Claude Code | Anthropic | No | Agentic coding in the terminal: reads and edits a codebase, runs commands and tests, uses MCP tools, subagents | A **development tool** for LIT; its outputs must not be training data (§11) |
| Claude Opus 5.5 | Anthropic | No | 1M-token context, adaptive thinking, tool use, vision, computer use | Same restriction |
| Claude Opus 4.8 | Anthropic | No | Previous Opus generation; 1M context, tools, vision | Same restriction |
| Claude Haiku 5.5 | Anthropic | No | Fast, low-cost tier with adaptive thinking | Same restriction |
| "Haiku 4.8" | — | — | **Unverified:** no such model is known; the previous Haiku was 4.5 | — |
| Qwen (Qwen3 family) | Alibaba | **Yes** (Apache 2.0) | Thinking and non-thinking modes, 119 languages, tool calling, MoE variants, Qwen-VL vision | **Base model for LIT fine-tunes** |
| Gemma (Gemma 3 family) | Google | **Yes** (Gemma Terms) | 270M–27B, 128K context and images (4B+), FunctionGemma, ShieldGemma | Alternative base; follow its licence |
| Gemini | Google | No | Long context, native multimodal (text, image, audio, video), Google Search grounding | Shows what search-grounded answers look like |
| ChatGPT (GPT models) | OpenAI | No (the GPT-OSS models are open, Apache 2.0) | Chat, image generation, voice, browsing, file analysis, agents | GPT-OSS is LIT's current teacher engine |
| Project Astra | Google DeepMind | No | Research prototype of a real-time camera-and-voice assistant with memory | Idea for Logic Voice and the camera features |
| "Luna" | — | — | **Unverified:** several products share the name; we couldn't confirm which one is meant | Tell us which one |

**What Logic SI already matches today** (through the website, not through weights): document and PDF reading, live web search with keyless sources, places and weather lookups, memory, five model tiers, voice, Telegram, WhatsApp and Instagram channels, an MCP server and a CLI.

**What it does not have:**
- **Image generation.** It writes image prompts but does not draw.
- **Its own model in production.** Answers still come from the hosted open engines.

---

## 11. Training-data rules (enforced in code)

1. **Consent:** only chats from users who opted in ("Use my chats to improve Logic") or rated a reply with consent.
2. **Personal data removed:** emails, phone numbers, IDs, keys and tokens, the user's own name, and names in greetings. Covered by `redactPersonalData` and its tests.
3. **Model-output provenance:** only replies **served by Logic's own models** (label "Logic …") are used.
   - Replies from a user's own key (Claude, ChatGPT, Gemini…) are excluded: `isTrainableReply`, with tests.
   - **Checked 23 Dec 2026:** all 44 stored chat examples were served by Logic models, so none had to be removed.
4. **No Claude outputs as training data:** Anthropic's terms forbid training competing models on Claude's outputs. Claude Code is used only to write LIT's code, tests and documents, never to generate training examples. The teacher is an open model (GPT-OSS), which the Apache 2.0 licence allows.
5. **Held-out evaluation:** the fact-check set is never trained on, and a model ships only if it beats the current best score.
6. **The repository is public:** training data and trained models are never committed. They live in private Supabase storage and a private Kaggle dataset.

---

## 12. Evaluation and safety
- **Fact score:** held-out LIT questions, scored 0 to 1 on every weekly run.
- **Language mirroring:** the reply must match the user's English, Tamil or Tanglish (curriculum and the `evaluate.py` cases).
- **Refusals:** medical, legal and money advice is pointed to a professional (Food unit question 6; corrections).
- **Structured output:** JSON validity for API answers.
- **Before any self-hosted model serves users:** red-team prompts (prompt injection, requests for personal data), a latency/cost check, and a rollback path to the hosted engine.

---

## 13. Roadmap for Logic SI
1. **Weekly (automatic):** collect consented chats, teacher curriculum, corrections, train logic-nano from scratch, evaluate, store.
2. **When there are ~500 examples:** GPU fine-tune of Qwen3-4B on Kaggle, then evaluate against the hosted engine.
3. **When 50+ ratings are collected:** KTO preference training runs automatically.
4. **If a fine-tune wins:** export it to GGUF and serve it on a small CPU VPS (Qwen3-0.6B/1.7B) or a rented GPU (4B/8B) behind the existing Logic API, with the hosted engine as fallback.
5. **Not planned:** foundation pre-training from zero at billions of parameters. The cost is out of scale for LIT today.

---

## 14. Sources and exact post links
- Profile: https://www.instagram.com/neuron.machinelearning/
- Post #39: https://www.instagram.com/p/Dgw_LggiDn3/
- Post #34: https://www.instagram.com/p/Dg2KXhaCNHp/
- Posts #15, #18, #23: https://www.instagram.com/reel/DhDQew9oG5r/ · https://www.instagram.com/reel/DhA0tVlIWhX/ · https://www.instagram.com/reel/Dg907lqI-Ue/
- All 293 posts: see §4. The same list is saved as `training/neuron/inventory.tsv`.
- Papers named on slides:
  - Rumelhart, Hinton & Williams, *Nature* 323 (1986);
  - Vaswani et al., arXiv 1706.03762 (2017);
  - Krizhevsky et al. (2012);
  - Brown et al. (2020).
- Model sources: Qwen3 announcement (qwenlm.github.io/blog/qwen3); Gemma 3 model card and Gemma Terms (ai.google.dev/gemma/terms).
- Verification script: `training/neuron/verify_carousels.py` (19/19 checks pass).

## 15. Final completeness statement
- **Listing: complete.** All 293 posts on the profile are inventoried with link, type, date, likes, comments and topic, and every caption was read and paraphrased.
- **Slides: partial.** Two carousels (#34 and #39) are extracted slide by slide: 21 slides, with every formula and number. 19 numeric claims were recomputed, and all match. The other 168 photo and carousel posts are covered by caption only.
- **Reels: caption only.** None of the 123 reels was watched.
- Gated e-books and code were not obtained, by design. No interactions were made.
