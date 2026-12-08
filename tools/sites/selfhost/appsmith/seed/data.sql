-- Fictional: Quillmark Bindery, a made-up bookbinding supplier. No real people or brands.
create table customers (id serial primary key, name text, contact text, email text, region text, plan text, status text, joined date);
insert into customers (name, contact, email, region, plan, status, joined)
select n, c, lower(split_part(c,' ',1)) || '@example.com', (array['North','South','East','West'])[1+i%4],
  (array['Starter','Studio','Press'])[1+i%3], (array['Active','Active','Trial','Paused'])[1+i%4], date '2026-01-12' + i::int*11
from unnest(array['Hollowfen Press','Marrow & Vale','Tinrow Studio','Sable Court Books','Pellick Paper Co','Oriel Bindery','Fenwick Folios','Brackenmill','Juniper Quire','Copperleaf Editions','Wrenfield Archive','Dunmore Letterpress','Salt Lane Zines','Heddle House','Aster Row Print','Millrace Journals','Ninebark Atelier','Thistledown Co','Larch Hollow','Piper Gate Books','Cinder Quay','Moss & Anvil','Rook Street Press','Yarrow Bound'],
  array['Ada Pellin','Bram Osei','Cleo Marsh','Dario Venn','Edie Halloran','Femi Adair','Greta Soll','Hugo Brandt','Ines Calder','Jonah Reyes','Kaia Lindqvist','Lio Marchetti','Mara Quill','Nico Farrow','Oona Teague','Pavel Hurst','Quinn Abara','Rhea Dunlop','Soren Vale','Tali Okonjo','Uma Prescott','Viggo Lane','Wren Castell','Yusuf Arden']) with ordinality t(n,c,i);
create table orders (id serial primary key, customer_id int references customers, item text, qty int, total numeric(10,2), status text, placed date);
insert into orders (customer_id, item, qty, total, status, placed)
select 1+(i*7)%24, (array['Linen thread','Bone folder','Book cloth','Greyboard','PVA glue','Awl set'])[1+i%6], 1+(i*3)%12,
  round((18 + (i*37)%420)::numeric,2), (array['Paid','Shipped','Pending','Refunded'])[1+i%4], date '2026-06-01' + i
from generate_series(1,180) i;
