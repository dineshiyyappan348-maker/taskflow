GYM DESK — GYM MEMBERSHIP MANAGER

Requirements
- Java JDK 11 or later
- MySQL Server running on localhost, port 3306
- MySQL account with permission to create/use gym_db

First-time setup
1. Edit database.properties beside run.bat. Set password= to your MySQL password. Keep url and user as supplied unless your MySQL settings differ.
2. Open database/gym.sql in MySQL Workbench and run the complete script once. It creates gym_db, the existing project tables, and sample data.
3. Double-click compile.bat and wait for “Compilation successful.”
4. Double-click run.bat to open Gym Desk.

The included plan prices are Monthly ₹1,000, Quarterly ₹2,700, Half-Yearly ₹5,000, and Annual ₹9,000. The app uses gym_db and the existing members, memberships, trainers, personal_training, payments, and attendance tables. No schema changes are required.

Activity log and generated monthly reports are saved in data. Database operations use JDBC PreparedStatements. The MySQL Connector/J driver is included in lib.

If the app reports a database connection error, confirm MySQL is running, the SQL setup ran successfully, and database.properties has the correct password. If Windows blocks the batch file, right-click it and choose Run.
