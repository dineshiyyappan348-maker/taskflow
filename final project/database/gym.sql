CREATE DATABASE IF NOT EXISTS gym_db;
USE gym_db;

CREATE TABLE members (
    member_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(60) NOT NULL,
    age INT NOT NULL,
    gender VARCHAR(10) NOT NULL,
    phone VARCHAR(10) NOT NULL,
    email VARCHAR(60) NOT NULL,
    address VARCHAR(100) NOT NULL,
    joining_date DATE NOT NULL,
    emergency_contact VARCHAR(10) NOT NULL
);

CREATE TABLE memberships (
    membership_id INT AUTO_INCREMENT PRIMARY KEY,
    member_id INT NOT NULL,
    plan_name VARCHAR(20) NOT NULL,
    start_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    fee DECIMAL(10,2) NOT NULL,
    status VARCHAR(10) NOT NULL,
    FOREIGN KEY (member_id) REFERENCES members(member_id) ON DELETE CASCADE
);

CREATE TABLE trainers (
    trainer_id INT AUTO_INCREMENT PRIMARY KEY,
    trainer_name VARCHAR(60) NOT NULL,
    specialization VARCHAR(40) NOT NULL,
    phone VARCHAR(10) NOT NULL
);

CREATE TABLE personal_training (
    training_id INT AUTO_INCREMENT PRIMARY KEY,
    member_id INT NOT NULL,
    trainer_id INT NOT NULL,
    session_date DATE NOT NULL,
    session_time TIME NOT NULL,
    fee DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (member_id) REFERENCES members(member_id) ON DELETE CASCADE,
    FOREIGN KEY (trainer_id) REFERENCES trainers(trainer_id)
);

CREATE TABLE payments (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    member_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_date DATE NOT NULL,
    method VARCHAR(10) NOT NULL,
    status VARCHAR(10) NOT NULL,
    FOREIGN KEY (member_id) REFERENCES members(member_id) ON DELETE CASCADE
);

CREATE TABLE attendance (
    attendance_id INT AUTO_INCREMENT PRIMARY KEY,
    member_id INT NOT NULL,
    attendance_date DATE NOT NULL,
    check_in_time TIME NOT NULL,
    FOREIGN KEY (member_id) REFERENCES members(member_id) ON DELETE CASCADE
);

INSERT INTO members (full_name, age, gender, phone, email, address, joining_date, emergency_contact) VALUES
('Arun Kumar', 24, 'Male', '9876543210', 'arun@example.com', 'T Nagar, Chennai', CURDATE(), '9876500001'),
('Priya Sharma', 28, 'Female', '9123456780', 'priya@example.com', 'Adyar, Chennai', CURDATE(), '9123400002'),
('Rahul Verma', 31, 'Male', '9988776655', 'rahul@example.com', 'Velachery, Chennai', DATE_SUB(CURDATE(), INTERVAL 40 DAY), '9988700003');

INSERT INTO trainers (trainer_name, specialization, phone) VALUES
('Karthik Raj', 'Weight Training', '9000011111'),
('Divya Menon', 'Yoga and Cardio', '9000022222'),
('Suresh Babu', 'CrossFit', '9000033333');

INSERT INTO memberships (member_id, plan_name, start_date, expiry_date, fee, status) VALUES
(1, 'Quarterly', DATE_SUB(CURDATE(), INTERVAL 85 DAY), DATE_ADD(CURDATE(), INTERVAL 5 DAY), 2700, 'Active'),
(2, 'Annual', CURDATE(), DATE_ADD(CURDATE(), INTERVAL 12 MONTH), 9000, 'Active'),
(3, 'Monthly', DATE_SUB(CURDATE(), INTERVAL 40 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY), 1000, 'Expired');

INSERT INTO payments (member_id, amount, payment_date, method, status) VALUES
(1, 2700, DATE_SUB(CURDATE(), INTERVAL 85 DAY), 'UPI', 'Paid'),
(2, 9000, CURDATE(), 'Card', 'Paid'),
(3, 1000, DATE_SUB(CURDATE(), INTERVAL 40 DAY), 'Cash', 'Paid');

INSERT INTO personal_training (member_id, trainer_id, session_date, session_time, fee) VALUES
(1, 1, CURDATE(), '06:30:00', 500),
(2, 2, CURDATE(), '07:30:00', 600);

INSERT INTO attendance (member_id, attendance_date, check_in_time) VALUES
(1, CURDATE(), '06:15:00'),
(2, CURDATE(), '07:20:00'),
(3, DATE_SUB(CURDATE(), INTERVAL 12 DAY), '18:05:00');
