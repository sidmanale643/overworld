-- More detail on finished workouts, so that progress, records and streaks can be worked out from them.

-- Which of the plan's workouts it was, such as 'push'. Null for one made up on the spot.
alter table public.workout_logs add column plan text check (plan <> '');

-- Each set can now say what it was for and how long it took. Sets saved before still read as working sets.
-- [{ "id": "barbell_deadlift", "name": "Deadlift",
--    "sets": [{ "type": "warmup", "kg": 40, "reps": 8 }, { "kg": 80, "reps": 5, "at": 1766650000000 }] }]
-- "type" is left out for a working set. "seconds" and "meters" are for timed and cardio sets. "id" is the exercise in
-- the catalog, and is left out for one typed in by hand.
comment on column public.workout_logs.exercises is
  'Done sets per exercise: [{ id?, name, sets: [{ type?, kg?, reps?, seconds?, meters?, at? }] }]. Weights in kg.';

-- The person's time zone, such as 'Asia/Kolkata', so the server knows when their day and week start.
alter table public.profiles add column time_zone text check (time_zone <> '');
