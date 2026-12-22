"""Scope rule: the documentation covers the STORY of Hunter x Hunter only (manga canon + its 2011 anime mapping).
Out of scope: music/songs, merchandise, collaborations, video games, stage plays, movies/novels, polls, real-world events,
non-canon / game-only / anime-original material, gallery & navigation pages, and real-world metadata (voice actors, dates, songs)."""
import re

OUT_CATS = {
    "Songs", "Character Song", "Musicals", "Collaborations", "Merchandise", "Real Events", "Video games", "Soundtracks",
    "Other media", "Opening Theme", "Ending Theme", "Popularity poll", "Omake", "Movies", "Novels", "Browse", "Lists", "Guides",
    "Greed Adventure", "Arena Battle", "Jump Shop", "Jump Characters Store", "Jump Festa", "LINE Stickers", "Real Escape Game",
    "HUNTER × HUNTER BASEBALL", "Pages using ISBN magic links", "Episode lists", "Real-life Weapons",
    "List of Episodes (1999 series)", "Original Video Animations", "Name Variants",
}
OUT_CAT_RE = re.compile(r"(^Non-canon|Movie|Anime-only|^Game-only|^1999 Anime|Anime-only|Drama CD|Image Gallery$)", re.I)
OUT_TYPES = {"music", "episode1999"}
OUT_IDS = {"Speckled Squirrel", "Raoul Mountain", "Chimera Ant Egg", "Dragon Vein", "On", "Midonite Government Environment Protection Bureau", "Hunterpedia", "Hunter × Hunter", "Huncyclopedia", "Timeline", "Story Arcs", "Name Variants",
           "List of Volumes and Chapters", "Exhibition: Togashi Yoshihiro -Puzzle-", "Hunter × Hunter (2011) DVD and Blu-ray Releases"}
# real-world metadata fields that are not part of the story
DROP_FIELDS = {"japanese voice", "english voice", "opening song", "ending song", "air date", "english air date", "release date",
               "page length", "game debut", "novel debut", "adapted", "anime", "story romaji title", "story kana title",
               "volume kanji title", "volume romaji title"}


# user decision (2026-12-18): keep these although they are anime-only / omake / navigation pages
KEEP_IDS = {"Bounty Hunter", "World Tree Guide", "Greed Island Tutorial", "Timeline"}


def out_of_scope(title, typ, cats):
    if title in KEEP_IDS:
        return False
    if title in OUT_IDS or typ in OUT_TYPES:
        return True
    if "/Image Gallery" in title or title.startswith(("Template:", "Hunterpedia:", "List of ")):
        return True
    if title.startswith("Hunter × Hunter") and typ in ("page", None):   # films, games, novels, soundtracks, stage...
        return True
    for c in cats:
        c = c.replace("Category:", "")
        if c in OUT_CATS or OUT_CAT_RE.search(c):
            return True
    return False
