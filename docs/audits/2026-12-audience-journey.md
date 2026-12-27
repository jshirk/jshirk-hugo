# Audience journey audit, December 2026

How a reader moves through jshirk.com: find it, read it, use it, come back. Counts come from a
build of `main` on 23 December 2026, before and after this branch. No traffic or signup numbers were
available, so nothing here estimates conversion.

## The short version

The writing and the signup form were in good shape. The path between articles was the weak spot, and
some older articles were visibly broken. A reader who finished most posts was offered the same three
articles as everyone else.

| | Before | After |
|---|---|---|
| Most posts sharing the same three "Read next" articles | 131 | 3 |
| Evergreen articles never suggested anywhere (of 206) | 145 | 2 |
| Posts showing raw `![Image](…)` code | 97 | 0 |
| Posts showing leftover HTML as a code block | 6 | 0 |
| Articles on topic pages | 15 | 42 |
| Posts with a "Put it into practice" step | 0 | 21 |
| Posts with an image in their structured data (of 303) | 0 | 303 |

## Stage by stage

### 1. Find it

- **Fixed:** search engines had no image for any article. Each now names its social card.
- **Fixed:** feed readers couldn't find the RSS feed from an article's address.
- **Fixed:** topic pages were three links each. They now hold 7 to 9 articles, so they're worth
  landing on, and the footer links to Topics and Start Here.
- **Fixed:** 13 articles on the topic pages had no description. Drafts are in for review.
- **Open:** 126 evergreen posts still have no description, so search results show their first lines.

### 2. Read it

- **Fixed:** "How to Start Spending Your Time More Wisely", one of three featured Focus articles,
  showed its whole how-to section as raw HTML.
- **Fixed:** raw image code in 97 posts, on list pages, in RSS and in search results. Images stored on
  this site now appear.
- **Open:** 54 images were linked straight from other sites. Many are gone and the rest would mean
  requests to other servers, so they're left out. Some could be replaced with images of your own.

### 3. Use it

- **Added:** "Put it into practice" ends 21 articles with one step, copied word for word from the
  article. The build fails if the sentence isn't there.
- **Added:** a line in the author note, from your About page: "If you try something you read here, tell
  me how it went." Older posts ask questions "in the comments", but there are no comments, so readers
  had no way to answer.
- **Changed:** in a topic, "Read next" now goes on to the next article in order.

### 4. Come back

- **Kept:** one signup, at the end, after something useful. No popups, no repeats, no urgency.
- **Added:** the same form at the end of topic pages. The header's Newsletter link used to send those
  readers back to the homepage.
- **Added:** RSS as an equal option, for people who would rather not give an email address.
- **Added:** GoatCounter counts a signup by page (never the email address), so you can see which
  articles lead people to subscribe. Content blockers will hide some of them.

## What's left, in order

1. **Review the drafts:** 13 descriptions, the `more:` lists in `data/collections.yaml`, and
   `data/practice.yaml`.
2. **Write descriptions for the other evergreen posts**, starting with whatever GoatCounter shows
   people reading.
3. **Approve the alt text** in `docs/redesign/image-alt-text-drafts.csv`. Images still say "Image",
   which helps nobody using a screen reader.
4. **Link between your 2025 and 2026 posts.** Most have no links to your other writing. "You Can't
   Change Alone" and "Three Tiny Steps to Building Lasting Habits" belong together, for example.
5. **Show people a past letter.** A link to one real newsletter would say more than any pitch.
6. **Fix one paragraph in "22 Ways to Save $22"** that is indented and shows as code.
7. **After a month, check the signup events** and put your effort into the topics that bring readers back.
