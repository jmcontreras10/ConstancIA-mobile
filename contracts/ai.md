# AI

Two features. Both need an account, because the limits are per user. Without one, or without a connection, Alternatives uses the rule on the phone.

## Before using it

The first time, the app says what is sent and that a company outside ConstancIA processes it. Nothing is sent until the user accepts. This can be turned off later in Profile.

## 1. Replace an exercise

For when a machine is taken. The answer is up to 3 exercises.

- **Receives:** the exercise, its muscle group, the ones already in the workout, and the language. The name of an exercise the user created is never sent.
- **Only from the catalog.** The AI gets a list of candidates and answers with ids. The server drops any id that is not in the list, is repeated, is excluded or is the same exercise. If none is left, the rule answers.
- **The user chooses.** Nothing changes until then. The choice uses the existing replacement, `replacesExerciseId`.

**The rule, without AI.** Among the exercises not excluded, in this order: same movement and different equipment, same movement, same muscle group. A tie goes by id. The phone has the same rule, and both run the same examples.

## 2. Coaching

- **Receives:** weekly numbers calculated on the phone, up to 12 weeks and 10 exercises, and the goals of the plan. No name, date of birth, email, notes, comments or photos. It does not read the synced documents.
- **Answers:** up to 6 observations and suggestions. Each one names the metric it is about. The server drops one about a metric that was not sent, or that mentions a number that was not sent.
- **No medical advice.** It does not diagnose, treat, or speak of injuries, illness, medicines or supplements, and never proposes a diet or an amount of calories. The user cannot write to it. The app always shows a fixed note: this is not medical advice, and pain or health questions are for a professional.
- **Without a connection,** the app shows the last answer with its date.

**The rule, without AI.** It compares the last two complete weeks and the goals, and answers with codes. The app has the text of each code in both languages.

## Protecting the spending

- The key is only on the server, in its environment. It is never in the app, the repository or CI.
- **Off by default.** Without `AI_ENABLED=true` and a key, the rule answers.
- **Per user and day (UTC):** 20 alternatives and 3 coaching.
- **Total per day:** a maximum in dollars, `AI_DAILY_BUDGET_USD`. Without it, the AI stays off.
- Before each call, the server reserves the most it could cost, in one operation that fails if the limit would be passed. Then it corrects it with the real cost. If the call fails without a known cost, the reservation stays. So requests at the same time never pass the limit.
- Each call has a maximum of output, a timeout, and no automatic retry.
- **When a limit is reached or the AI fails,** the answer is still `200`, with `source: "rule"` and the reason in `fallbackReason`. The app shows when an answer comes from the rule.
- The server stores the counts and the cost, not what was sent or answered.
- **Collections:** `aiUsage`, by account and day, and `aiBudget`, by day.

## Tests and evals

- Tests use a fake AI behind the same interface: good answers, invented ids, broken JSON, timeouts and medical advice. No test uses the network.
- **Evals** are apart, in `apps/api/evals`, run by hand with a real key and their own spending limit. They compare the AI with the rule on the same cases:
  - Alternatives: how often an expert's accepted answer is in the 3, how often the equipment is really different, and invalid ids before cleaning.
  - Coaching: whether the numbers are right, whether it names what matters in the case, and whether it gives medical advice.
- **If the AI does not beat the rule, the feature ships with only the rule.** The results go in the pull request.
