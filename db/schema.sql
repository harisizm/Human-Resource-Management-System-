-- People and their reporting line. The immediate supervisor does the appraising.
create table users (
  id            int generated always as identity primary key,
  name          text not null,
  email         text not null unique,
  password_hash text not null,
  role          text not null check (role in ('hr', 'manager', 'employee')),
  job_title     text not null,
  department    text not null,
  manager_id    int references users (id)
);

-- What each score means, so every manager rates against the same wording.
-- anchors[1] describes a score of 1 and anchors[5] a score of 5.
create table standards (
  id          int generated always as identity primary key,
  name        text not null unique,
  description text not null,
  anchors     text[] not null check (array_length(anchors, 1) = 5),
  active      boolean not null default true
);

create table cycles (
  id        int generated always as identity primary key,
  name      text not null unique,
  starts_on date not null,
  ends_on   date not null check (ends_on > starts_on),
  status    text not null default 'open' check (status in ('open', 'closed'))
);

-- Only one cycle can be open at a time.
create unique index one_open_cycle on cycles (status) where status = 'open';

-- The critical incident log.
create table incidents (
  id          int generated always as identity primary key,
  employee_id int not null references users (id),
  author_id   int not null references users (id),
  standard_id int references standards (id),
  kind        text not null check (kind in ('positive', 'negative')),
  happened_on date not null,
  description text not null
);
create index incidents_by_employee on incidents (employee_id, happened_on);

create table reviews (
  id               int generated always as identity primary key,
  cycle_id         int not null references cycles (id),
  employee_id      int not null references users (id),
  manager_id       int not null references users (id),
  status           text not null default 'draft' check (status in ('draft', 'submitted', 'finalised')),
  summary          text not null default '',
  hr_note          text not null default '',
  finalised_by     int references users (id),
  finalised_at     timestamptz,
  employee_comment text not null default '',
  acknowledged_at  timestamptz,
  unique (cycle_id, employee_id)
);

-- When HR adjusts a score, manager_score keeps what the manager gave. It stays
-- null while nobody has changed the score.
create table ratings (
  review_id     int not null references reviews (id) on delete cascade,
  standard_id   int not null references standards (id),
  score         int not null check (score between 1 and 5),
  reason        text not null default '',
  manager_score int check (manager_score between 1 and 5),
  adjust_reason text not null default '',
  primary key (review_id, standard_id)
);
