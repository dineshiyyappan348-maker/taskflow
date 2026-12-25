package gym;

import java.io.FileInputStream;
import java.io.IOException;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

public final class DBConnection {
    private DBConnection() {}

    public static Connection getConnection() throws SQLException {
        Properties p = new Properties();
        try (FileInputStream in = new FileInputStream("database.properties")) {
            p.load(in);
        } catch (IOException e) {
            throw new SQLException("Cannot read database.properties. Keep it beside run.bat.", e);
        }
        return DriverManager.getConnection(p.getProperty("url", "jdbc:mysql://localhost:3306/gym_db"),
                p.getProperty("user", "root"), p.getProperty("password", ""));
    }
}
