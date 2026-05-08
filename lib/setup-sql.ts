// SQL to seed the database — runs on every query to keep tables pristine
export const SETUP_SQL = `
CREATE TABLE departments(id INTEGER PRIMARY KEY, name TEXT, location TEXT, budget INTEGER);
INSERT INTO departments VALUES
(1,'Engineering','San Francisco',5000000),
(2,'Sales','New York',3000000),
(3,'Marketing','Los Angeles',2000000),
(4,'HR','Chicago',1000000),
(5,'Finance','Boston',2500000);

CREATE TABLE employees(id INTEGER PRIMARY KEY, name TEXT, department_id INTEGER, salary INTEGER, manager_id INTEGER, hire_date TEXT, email TEXT, job_title TEXT);
INSERT INTO employees VALUES
(1,'Alice Johnson',1,95000,NULL,'2018-03-15','alice@company.com','CTO'),
(2,'Bob Smith',1,80000,1,'2019-06-01','bob@company.com','Senior Engineer'),
(3,'Charlie Brown',1,75000,1,'2020-01-10','charlie@company.com','Engineer'),
(4,'Diana Prince',2,90000,NULL,'2017-09-20','diana@company.com','VP Sales'),
(5,'Edward Norton',2,65000,4,'2021-02-15','edward@company.com','Sales Rep'),
(6,'Fiona Apple',2,70000,4,'2020-08-03','fiona@company.com','Sales Manager'),
(7,'George Lucas',3,85000,NULL,'2018-11-12','george@company.com','Marketing Director'),
(8,'Hannah Reed',3,60000,7,'2022-04-18','hannah@company.com','Marketing Specialist'),
(9,'Ian Fleming',4,70000,NULL,'2019-05-22','ian@company.com','HR Director'),
(10,'Julia Hayes',5,95000,NULL,'2017-07-08','julia@company.com','CFO'),
(11,'Kevin Park',5,72000,10,'2020-10-30','kevin@company.com','Accountant'),
(12,'Laura Chen',1,78000,1,'2021-03-14','laura@company.com','Engineer'),
(13,'Mike Davis',2,68000,4,'2022-01-05','mike@company.com','Sales Rep'),
(14,'Nina Patel',3,62000,7,'2023-02-20','nina@company.com','Marketing Specialist'),
(15,'Oscar Reyes',NULL,50000,NULL,'2023-06-01','oscar@company.com','Contractor');

CREATE TABLE customers(id INTEGER PRIMARY KEY, name TEXT, email TEXT, country TEXT, city TEXT, signup_date TEXT);
INSERT INTO customers VALUES
(1,'Alice Brooks','alice.b@example.com','USA','New York','2022-01-15'),
(2,'Bob Chen','bob.c@example.com','USA','San Francisco','2022-03-10'),
(3,'Carlos Rivera','carlos.r@example.com','Mexico','Mexico City','2022-05-20'),
(4,'Daniela Silva','daniela.s@example.com','Brazil','Sao Paulo','2022-07-01'),
(5,'Eric Lindberg','eric.l@example.com','Sweden','Stockholm','2022-08-15'),
(6,'Fatima Hassan','fatima.h@example.com','UAE','Dubai','2022-09-22'),
(7,'Gina Romano','gina.r@example.com','Italy','Rome','2022-10-05'),
(8,'Hiroshi Tanaka','hiroshi.t@example.com','Japan','Tokyo','2022-11-12'),
(9,'Isabella Cruz','isabella.c@example.com','Spain','Madrid','2023-01-08'),
(10,'James Wright','james.w@example.com','UK','London','2023-02-14'),
(11,'Kira Petrov','kira.p@example.com','Russia','Moscow','2023-03-20'),
(12,'Liam OBrien','liam.o@example.com','Ireland','Dublin','2023-04-15');

CREATE TABLE products(id INTEGER PRIMARY KEY, name TEXT, category TEXT, price REAL, stock INTEGER);
INSERT INTO products VALUES
(1,'Wireless Mouse','Electronics',29.99,250),
(2,'Mechanical Keyboard','Electronics',129.99,80),
(3,'USB-C Cable','Electronics',12.99,500),
(4,'Office Chair','Furniture',249.99,35),
(5,'Standing Desk','Furniture',499.99,20),
(6,'Notebook','Stationery',5.99,800),
(7,'Pen Set','Stationery',14.99,600),
(8,'Monitor 27in','Electronics',329.99,45),
(9,'Headphones','Electronics',89.99,120),
(10,'Desk Lamp','Furniture',39.99,90),
(11,'Sticky Notes','Stationery',3.99,1000),
(12,'Webcam','Electronics',69.99,65);

CREATE TABLE orders(id INTEGER PRIMARY KEY, customer_id INTEGER, order_date TEXT, status TEXT, total REAL);
INSERT INTO orders VALUES
(1,1,'2023-01-10','completed',159.97),
(2,2,'2023-01-12','completed',559.98),
(3,1,'2023-02-05','completed',89.99),
(4,3,'2023-02-15','cancelled',249.99),
(5,4,'2023-03-01','completed',1029.95),
(6,5,'2023-03-10','completed',42.97),
(7,2,'2023-03-22','completed',142.98),
(8,6,'2023-04-05','pending',99.99),
(9,7,'2023-04-18','completed',79.98),
(10,8,'2023-05-01','completed',359.98),
(11,1,'2023-05-15','completed',65.97),
(12,9,'2023-06-02','completed',219.97),
(13,10,'2023-06-10','pending',499.99),
(14,3,'2023-06-20','completed',32.98),
(15,11,'2023-07-01','completed',159.97),
(16,4,'2023-07-15','returned',89.99),
(17,12,'2023-08-01','completed',449.96),
(18,5,'2023-08-10','completed',23.97),
(19,2,'2023-08-25','completed',689.98),
(20,6,'2023-09-05','pending',129.99);

CREATE TABLE order_items(id INTEGER PRIMARY KEY, order_id INTEGER, product_id INTEGER, quantity INTEGER, unit_price REAL);
INSERT INTO order_items VALUES
(1,1,1,2,29.99),(2,1,3,5,12.99),(3,1,6,5,5.99),
(4,2,2,1,129.99),(5,2,4,1,249.99),(6,2,5,1,499.99),
(7,3,9,1,89.99),
(8,4,4,1,249.99),
(9,5,5,2,499.99),(10,5,8,1,29.97),
(11,6,7,2,14.99),(12,6,11,3,3.99),
(13,7,9,1,89.99),(14,7,1,1,29.99),(15,7,7,1,14.99),
(16,8,12,1,69.99),(17,8,10,1,29.99),
(18,9,7,4,14.99),(19,9,6,3,5.99),
(20,10,8,1,329.99),(21,10,9,1,29.99),
(22,11,3,3,12.99),(23,11,7,1,14.99),(24,11,11,3,3.99),
(25,12,9,1,89.99),(26,12,2,1,129.99),
(27,13,5,1,499.99),
(28,14,3,2,12.99),(29,14,6,1,5.99),
(30,15,1,2,29.99),(31,15,3,5,12.99),(32,15,6,5,5.99),
(33,16,9,1,89.99),
(34,17,4,1,249.99),(35,17,8,1,199.97),
(36,18,11,3,3.99),(37,18,6,2,5.99),
(38,19,5,1,499.99),(39,19,2,1,129.99),(40,19,9,1,59.99),
(41,20,2,1,129.99);

CREATE TABLE students(id INTEGER PRIMARY KEY, name TEXT, age INTEGER, gpa REAL, major TEXT, enrollment_year INTEGER);
INSERT INTO students VALUES
(1,'Aaron Kim',21,3.8,'Computer Science',2021),
(2,'Beth Liu',22,3.5,'Mathematics',2020),
(3,'Carl Mendez',20,3.9,'Computer Science',2022),
(4,'Dora Singh',23,3.2,'Physics',2019),
(5,'Evan Wright',21,2.9,'Mathematics',2021),
(6,'Faye Adler',19,3.7,'Computer Science',2023),
(7,'Greg Hall',22,3.4,'Engineering',2020),
(8,'Hana Ito',20,3.6,'Physics',2022),
(9,'Ivan Petrov',24,3.1,'Engineering',2018),
(10,'Jenny Park',21,3.85,'Computer Science',2021);

CREATE TABLE courses(id INTEGER PRIMARY KEY, name TEXT, credits INTEGER, department TEXT, instructor TEXT);
INSERT INTO courses VALUES
(1,'Database Systems',4,'Computer Science','Prof. Smith'),
(2,'Calculus II',4,'Mathematics','Prof. Lee'),
(3,'Data Structures',4,'Computer Science','Prof. Smith'),
(4,'Quantum Mechanics',3,'Physics','Prof. Khan'),
(5,'Linear Algebra',3,'Mathematics','Prof. Lee'),
(6,'Algorithms',4,'Computer Science','Prof. Davis'),
(7,'Thermodynamics',3,'Engineering','Prof. Wong'),
(8,'Statistics',3,'Mathematics','Prof. Garcia');

CREATE TABLE enrollments(id INTEGER PRIMARY KEY, student_id INTEGER, course_id INTEGER, grade TEXT, semester TEXT);
INSERT INTO enrollments VALUES
(1,1,1,'A','Fall 2023'),(2,1,3,'A-','Fall 2023'),(3,1,6,'B+','Spring 2024'),
(4,2,2,'B','Fall 2023'),(5,2,5,'A','Spring 2024'),
(6,3,1,'A','Fall 2023'),(7,3,6,'A','Spring 2024'),(8,3,3,'A','Fall 2023'),
(9,4,4,'C+','Fall 2023'),(10,4,7,'B','Spring 2024'),
(11,5,2,'C','Fall 2023'),(12,5,5,'B-','Spring 2024'),
(13,6,1,'A','Spring 2024'),(14,6,3,'A-','Spring 2024'),
(15,7,7,'B+','Fall 2023'),
(16,8,4,'A','Fall 2023'),(17,8,8,'A-','Spring 2024'),
(18,9,7,'B','Fall 2023'),
(19,10,1,'A','Fall 2023'),(20,10,6,'A','Spring 2024');

CREATE TABLE movies(id INTEGER PRIMARY KEY, title TEXT, year INTEGER, genre TEXT, rating REAL, box_office INTEGER);
INSERT INTO movies VALUES
(1,'The Matrix',1999,'Sci-Fi',8.7,466000000),
(2,'Inception',2010,'Sci-Fi',8.8,836000000),
(3,'The Godfather',1972,'Crime',9.2,246000000),
(4,'Pulp Fiction',1994,'Crime',8.9,213000000),
(5,'Forrest Gump',1994,'Drama',8.8,678000000),
(6,'The Dark Knight',2008,'Action',9.0,1004000000),
(7,'Interstellar',2014,'Sci-Fi',8.6,677000000),
(8,'Parasite',2019,'Thriller',8.5,258000000),
(9,'La La Land',2016,'Musical',8.0,471000000),
(10,'Mad Max: Fury Road',2015,'Action',8.1,374000000);

CREATE TABLE actors(id INTEGER PRIMARY KEY, name TEXT, birth_year INTEGER, nationality TEXT);
INSERT INTO actors VALUES
(1,'Keanu Reeves',1964,'Canadian'),
(2,'Leonardo DiCaprio',1974,'American'),
(3,'Marlon Brando',1924,'American'),
(4,'Al Pacino',1940,'American'),
(5,'John Travolta',1954,'American'),
(6,'Tom Hanks',1956,'American'),
(7,'Christian Bale',1974,'British'),
(8,'Matthew McConaughey',1969,'American'),
(9,'Song Kang-ho',1967,'South Korean'),
(10,'Ryan Gosling',1980,'Canadian'),
(11,'Emma Stone',1988,'American'),
(12,'Tom Hardy',1977,'British'),
(13,'Charlize Theron',1975,'South African');

CREATE TABLE movie_actors(movie_id INTEGER, actor_id INTEGER, role TEXT);
INSERT INTO movie_actors VALUES
(1,1,'Neo'),
(2,2,'Cobb'),
(3,3,'Don Vito Corleone'),(3,4,'Michael Corleone'),
(4,5,'Vincent Vega'),
(5,6,'Forrest Gump'),
(6,7,'Bruce Wayne'),
(7,8,'Cooper'),
(8,9,'Mr. Park'),
(9,10,'Sebastian'),(9,11,'Mia'),
(10,12,'Max Rockatansky'),(10,13,'Furiosa');
`;
