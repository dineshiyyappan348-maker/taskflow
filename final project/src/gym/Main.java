package gym;

import javax.swing.*;
import javax.swing.table.DefaultTableModel;
import java.awt.*;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

public class Main extends JFrame {
    private static final Color INK = new Color(34, 48, 62);
    private static final String[] PLANS = {"Monthly", "Quarterly", "Half-Yearly", "Annual"};
    private static final int[] MONTHS = {1, 3, 6, 12};
    private static final double[] FEES = {1000, 2700, 5000, 9000};
    private JTabbedPane tabs;

    public static void main(String[] args) {
        SwingUtilities.invokeLater(() -> new Main().setVisible(true));
    }

    private Main() {
        super("Gym Desk | Membership Manager");
        setDefaultCloseOperation(EXIT_ON_CLOSE);
        setMinimumSize(new Dimension(980, 640));
        setSize(1150, 740);
        setLocationRelativeTo(null);
        getContentPane().setBackground(new Color(246, 248, 251));
        setLayout(new BorderLayout());
        JLabel title = new JLabel("  GYM DESK     Membership management made simple");
        title.setOpaque(true); title.setBackground(INK); title.setForeground(Color.WHITE);
        title.setFont(new Font("SansSerif", Font.BOLD, 20)); title.setBorder(BorderFactory.createEmptyBorder(18, 10, 18, 10));
        add(title, BorderLayout.NORTH);
        tabs = new JTabbedPane();
        tabs.addTab("Members", memberPanel());
        tabs.addTab("Memberships", membershipPanel());
        tabs.addTab("Training & Trainers", trainingPanel());
        tabs.addTab("Payments", paymentPanel());
        tabs.addTab("Attendance", attendancePanel());
        tabs.addTab("Expiry", expiryPanel());
        tabs.addTab("Reports & Activity", reportPanel());
        add(tabs, BorderLayout.CENTER);
        add(footer(), BorderLayout.SOUTH);
        try (Connection ignored = DBConnection.getConnection()) { }
        catch (SQLException e) { SwingUtilities.invokeLater(() -> error("Database connection", e)); }
    }

    private JPanel footer() {
        JPanel p = new JPanel(new FlowLayout(FlowLayout.LEFT));
        p.setBackground(new Color(246,248,251));
        JLabel msg = new JLabel("Connected to gym_db when MySQL is running. Choose a section above to get started.");
        msg.setForeground(new Color(89,102,116)); p.add(msg); return p;
    }

    private JPanel panel(String heading, String hint) {
        JPanel p = new JPanel(new BorderLayout(12,12)); p.setBorder(BorderFactory.createEmptyBorder(18,20,18,20)); p.setBackground(new Color(246,248,251));
        JPanel top = new JPanel(new GridLayout(0,1,3,3)); top.setOpaque(false);
        JLabel h = new JLabel(heading); h.setFont(new Font("SansSerif", Font.BOLD, 22)); h.setForeground(INK);
        JLabel sub = new JLabel(hint); sub.setForeground(new Color(94,108,122)); top.add(h); top.add(sub); p.add(top,BorderLayout.NORTH); return p;
    }

    private JPanel actions(Component... buttons) {
        JPanel p = new JPanel(new FlowLayout(FlowLayout.LEFT,8,4)); p.setOpaque(false);
        for (Component b:buttons) { if (b instanceof JButton) ((JButton)b).setFocusPainted(false); p.add(b); } return p;
    }
    private JButton button(String text, Runnable run) { JButton b=new JButton(text); b.addActionListener(e -> run.run()); return b; }
    private JPanel tablePanel(String heading, String hint, String query, String[] columns, Object... params) {
        JPanel p=panel(heading,hint); JTable table=new JTable(); table.setRowHeight(25); table.setAutoCreateRowSorter(true);
        JScrollPane scroll=new JScrollPane(table); p.add(scroll,BorderLayout.CENTER);
        Runnable refresh=()->load(table,query,columns,params);
        p.add(actions(button("Refresh",refresh)),BorderLayout.SOUTH); refresh.run(); return p;
    }

    private void load(JTable table, String query, String[] columns, Object... params) {
        DefaultTableModel model=new DefaultTableModel(columns,0) { public boolean isCellEditable(int r,int c){return false;} };
        try (Connection c=DBConnection.getConnection(); PreparedStatement s=c.prepareStatement(query)) {
            bind(s,params); try(ResultSet r=s.executeQuery()) { while(r.next()) { Object[] row=new Object[columns.length]; for(int i=0;i<row.length;i++) row[i]=r.getObject(i+1); model.addRow(row); } }
            table.setModel(model);
        } catch(SQLException e) { table.setModel(model); error("Could not load records",e); }
    }

    private JPanel memberPanel() {
        JPanel p=panel("Members","Register and maintain member details. Search by name, phone number, or member ID.");
        JTable table=new JTable(); table.setRowHeight(24); table.setAutoCreateRowSorter(true); p.add(new JScrollPane(table),BorderLayout.CENTER);
        JTextField search=new JTextField(18);
        Runnable refresh=()->load(table,"SELECT member_id,full_name,age,gender,phone,email,address,joining_date,emergency_contact FROM members WHERE full_name LIKE ? OR phone LIKE ? OR CAST(member_id AS CHAR) LIKE ? ORDER BY member_id",new String[]{"ID","Full name","Age","Gender","Phone","Email","Address","Joined","Emergency contact"},"%"+search.getText().trim()+"%","%"+search.getText().trim()+"%","%"+search.getText().trim()+"%");
        p.add(actions(new JLabel("Search"),search,button("Find",refresh),button("Show all",()->{search.setText("");refresh.run();}),button("Register member",()->register(refresh)),button("Update selected",()->editMember(table,refresh)),button("Delete selected",()->deleteMember(table,refresh))),BorderLayout.SOUTH);
        refresh.run(); return p;
    }

    private Object[] memberFields(boolean editing, Object[] old) {
        JTextField[] f=new JTextField[7]; String[] labels={"Full name","Age","Phone (10 digits)","Email","Address","Emergency contact (10 digits)","Gender (Male/Female/Other)"};
        JPanel form=new JPanel(new GridLayout(labels.length,2,8,8));
        String[] values=editing?new String[]{""+old[1],""+old[2],""+old[4],""+old[5],""+old[6],""+old[8],""+old[3]}:new String[]{"","","","","","","Male"};
        for(int i=0;i<labels.length;i++){ f[i]=new JTextField(values[i]); form.add(new JLabel(labels[i])); form.add(f[i]); }
        while(JOptionPane.showConfirmDialog(this,form,editing?"Update member":"Register member",JOptionPane.OK_CANCEL_OPTION,JOptionPane.PLAIN_MESSAGE)==JOptionPane.OK_OPTION){
            try { String name=req(f[0].getText(),"Full name"); int age=Integer.parseInt(f[1].getText().trim()); if(age<10||age>100)throw new IllegalArgumentException("Age must be between 10 and 100."); String phone=f[2].getText().trim(), emergency=f[5].getText().trim(); if(!phone.matches("\\d{10}")||!emergency.matches("\\d{10}"))throw new IllegalArgumentException("Phone numbers must contain exactly 10 digits."); String email=f[3].getText().trim(); if(!email.matches("[\\w.+-]+@[\\w.-]+\\.[a-zA-Z]{2,}"))throw new IllegalArgumentException("Enter a valid email address."); String gender=f[6].getText().trim(); if(!List.of("Male","Female","Other").contains(gender))throw new IllegalArgumentException("Gender must be Male, Female, or Other."); return new Object[]{name,age,phone,email,req(f[4].getText(),"Address"),emergency,gender}; }
            catch(RuntimeException ex){error("Check the member details",ex);}
        } return null;
    }
    private void register(Runnable refresh){ Object[] v=memberFields(false,null); if(v==null)return; try(Connection c=DBConnection.getConnection();PreparedStatement s=c.prepareStatement("INSERT INTO members(full_name,age,gender,phone,email,address,joining_date,emergency_contact) VALUES(?,?,?,?,?,?,?,?)",Statement.RETURN_GENERATED_KEYS)){s.setObject(1,v[0]);s.setObject(2,v[1]);s.setObject(3,v[6]);s.setObject(4,v[2]);s.setObject(5,v[3]);s.setObject(6,v[4]);s.setDate(7,Date.valueOf(LocalDate.now()));s.setObject(8,v[5]);s.executeUpdate();log("Registered member "+v[0]);info("Member registered.");refresh.run();}catch(Exception e){error("Could not register member",e);} }
    private Object[] selected(JTable t){int row=t.getSelectedRow(); if(row<0){info("Select a row first.");return null;} int model=t.convertRowIndexToModel(row); Object[] a=new Object[t.getColumnCount()]; for(int i=0;i<a.length;i++)a[i]=t.getModel().getValueAt(model,i); return a;}
    private void editMember(JTable t,Runnable refresh){Object[] old=selected(t);if(old==null)return;Object[] v=memberFields(true,old);if(v==null)return;try(Connection c=DBConnection.getConnection();PreparedStatement s=c.prepareStatement("UPDATE members SET full_name=?,age=?,phone=?,email=?,address=?,emergency_contact=?,gender=? WHERE member_id=?")){for(int i=0;i<7;i++)s.setObject(i+1,v[i]);s.setObject(8,old[0]);s.executeUpdate();log("Updated member "+old[0]);refresh.run();}catch(Exception e){error("Could not update member",e);}}
    private void deleteMember(JTable t,Runnable refresh){Object[] row=selected(t);if(row==null)return;if(JOptionPane.showConfirmDialog(this,"Delete this member and related records?","Confirm deletion",JOptionPane.YES_NO_OPTION)!=JOptionPane.YES_OPTION)return;try(Connection c=DBConnection.getConnection();PreparedStatement s=c.prepareStatement("DELETE FROM members WHERE member_id=?")){s.setObject(1,row[0]);s.executeUpdate();log("Deleted member "+row[0]);refresh.run();}catch(Exception e){error("Could not delete member",e);}}

    private JPanel membershipPanel(){JPanel p=panel("Memberships","Assign one of the original plans and review current membership records.");JTable t=new JTable();t.setRowHeight(24);t.setAutoCreateRowSorter(true);p.add(new JScrollPane(t),BorderLayout.CENTER);Runnable r=()->load(t,"SELECT ms.membership_id,m.member_id,m.full_name,ms.plan_name,ms.start_date,ms.expiry_date,ms.fee,CASE WHEN ms.expiry_date<CURDATE() THEN 'Expired' ELSE 'Active' END FROM memberships ms JOIN members m ON m.member_id=ms.member_id ORDER BY ms.expiry_date",new String[]{"Membership ID","Member ID","Member","Plan","Start","Expiry","Fee","Status"});p.add(actions(button("Refresh",r),button("View plans & prices",this::showPlans),button("Assign plan",this::assignPlan)),BorderLayout.SOUTH);r.run();return p;}
    private void showPlans(){JOptionPane.showMessageDialog(this,"Monthly — ₹1,000 (1 month)\nQuarterly — ₹2,700 (3 months)\nHalf-Yearly — ₹5,000 (6 months)\nAnnual — ₹9,000 (12 months)","Membership plans",JOptionPane.INFORMATION_MESSAGE);}
    private void assignPlan(){try{int id=Integer.parseInt(JOptionPane.showInputDialog(this,"Member ID:"));String[] p={"Monthly — ₹1,000","Quarterly — ₹2,700","Half-Yearly — ₹5,000","Annual — ₹9,000"};int n=JOptionPane.showOptionDialog(this,"Choose a plan","Assign membership",0,JOptionPane.PLAIN_MESSAGE,null,p,p[0]);if(n<0)return;String date=JOptionPane.showInputDialog(this,"Start date (yyyy-mm-dd):",LocalDate.now());LocalDate start=LocalDate.parse(date);LocalDate exp=start.plusMonths(MONTHS[n]);try(Connection c=DBConnection.getConnection();PreparedStatement s=c.prepareStatement("INSERT INTO memberships(member_id,plan_name,start_date,expiry_date,fee,status) VALUES(?,?,?,?,?,?)")){s.setInt(1,id);s.setString(2,PLANS[n]);s.setDate(3,Date.valueOf(start));s.setDate(4,Date.valueOf(exp));s.setDouble(5,FEES[n]);s.setString(6,exp.isBefore(LocalDate.now())?"Expired":"Active");s.executeUpdate();log("Assigned "+PLANS[n]+" plan to member "+id);info("Plan assigned. Expiry: "+exp);tabs.setSelectedIndex(1);}}catch(Exception e){error("Could not assign plan. Check the member ID and date.",e);}}

    private JPanel trainingPanel(){JPanel p=panel("Training & trainers","Review trainer details, assign a trainer, and see member session history.");JTable t=new JTable();t.setRowHeight(24);t.setAutoCreateRowSorter(true);p.add(new JScrollPane(t),BorderLayout.CENTER);Runnable trainers=()->load(t,"SELECT trainer_id,trainer_name,specialization,phone FROM trainers ORDER BY trainer_id",new String[]{"Trainer ID","Name","Specialization","Phone"});p.add(actions(button("Trainer details",trainers),button("Member training history",()->{try{int id=Integer.parseInt(JOptionPane.showInputDialog(this,"Member ID:"));load(t,"SELECT pt.training_id,t.trainer_name,t.specialization,pt.session_date,pt.session_time,pt.fee FROM personal_training pt JOIN trainers t ON t.trainer_id=pt.trainer_id WHERE pt.member_id=? ORDER BY pt.session_date DESC",new String[]{"Session ID","Trainer","Specialization","Date","Time","Fee"},id);}catch(Exception e){error("Could not view training history",e);}}),button("Assign personal training",this::assignTraining)),BorderLayout.SOUTH);trainers.run();return p;}
    private void assignTraining(){try{int member=Integer.parseInt(JOptionPane.showInputDialog(this,"Member ID:"));String trainers=tableText("SELECT trainer_id,trainer_name,specialization FROM trainers ORDER BY trainer_id");String idS=JOptionPane.showInputDialog(this,"Available trainers:\n"+trainers+"\nEnter trainer ID:");int trainer=Integer.parseInt(idS);LocalDate date=LocalDate.parse(JOptionPane.showInputDialog(this,"Session date (yyyy-mm-dd):",LocalDate.now()));LocalTime time=LocalTime.parse(JOptionPane.showInputDialog(this,"Session time (HH:mm):","07:00"));double fee=Double.parseDouble(JOptionPane.showInputDialog(this,"Training fee:"));if(fee<=0)throw new IllegalArgumentException("Fee must be greater than zero.");try(Connection c=DBConnection.getConnection();PreparedStatement s=c.prepareStatement("INSERT INTO personal_training(member_id,trainer_id,session_date,session_time,fee) VALUES(?,?,?,?,?)")){s.setInt(1,member);s.setInt(2,trainer);s.setDate(3,Date.valueOf(date));s.setTime(4,Time.valueOf(time));s.setDouble(5,fee);s.executeUpdate();log("Trainer "+trainer+" assigned to member "+member);info("Training session assigned.");}}catch(Exception e){error("Could not assign training",e);}}

    private JPanel paymentPanel(){JPanel p=panel("Payments","Record membership payments and browse payment history.");JTable t=new JTable();t.setRowHeight(24);t.setAutoCreateRowSorter(true);p.add(new JScrollPane(t),BorderLayout.CENTER);Runnable r=()->load(t,"SELECT p.payment_id,m.member_id,m.full_name,p.amount,p.payment_date,p.method,p.status FROM payments p JOIN members m ON m.member_id=p.member_id ORDER BY p.payment_date DESC,p.payment_id DESC",new String[]{"Payment ID","Member ID","Member","Amount","Date","Method","Status"});p.add(actions(button("Refresh",r),button("Record payment",()->recordPayment(r))),BorderLayout.SOUTH);r.run();return p;}
    private void recordPayment(Runnable refresh){try{int id=Integer.parseInt(JOptionPane.showInputDialog(this,"Member ID:"));double amount=Double.parseDouble(JOptionPane.showInputDialog(this,"Amount (₹):"));if(amount<=0)throw new IllegalArgumentException("Amount must be greater than zero.");String method=(String)JOptionPane.showInputDialog(this,"Payment method:","Record payment",JOptionPane.PLAIN_MESSAGE,null,new String[]{"Cash","UPI","Card"},"UPI");if(method==null)return;String status=(String)JOptionPane.showInputDialog(this,"Payment status:","Record payment",JOptionPane.PLAIN_MESSAGE,null,new String[]{"Paid","Pending"},"Paid");if(status==null)return;try(Connection c=DBConnection.getConnection();PreparedStatement s=c.prepareStatement("INSERT INTO payments(member_id,amount,payment_date,method,status) VALUES(?,?,?,?,?)")){s.setInt(1,id);s.setDouble(2,amount);s.setDate(3,Date.valueOf(LocalDate.now()));s.setString(4,method);s.setString(5,status);s.executeUpdate();log("Payment of "+amount+" ("+method+") from member "+id);refresh.run();info("Payment recorded.");}}catch(Exception e){error("Could not record payment",e);}}

    private JPanel attendancePanel(){JPanel p=panel("Attendance","Record today's check-in and review attendance for a member or everyone.");JTable t=new JTable();t.setRowHeight(24);t.setAutoCreateRowSorter(true);p.add(new JScrollPane(t),BorderLayout.CENTER);Runnable all=()->load(t,"SELECT a.attendance_id,m.member_id,m.full_name,a.attendance_date,a.check_in_time FROM attendance a JOIN members m ON m.member_id=a.member_id ORDER BY a.attendance_date DESC,a.check_in_time DESC",new String[]{"Record ID","Member ID","Member","Date","Check-in"});p.add(actions(button("View all attendance",all),button("View member attendance",()->{try{int id=Integer.parseInt(JOptionPane.showInputDialog(this,"Member ID:"));load(t,"SELECT a.attendance_id,m.member_id,m.full_name,a.attendance_date,a.check_in_time FROM attendance a JOIN members m ON m.member_id=a.member_id WHERE m.member_id=? ORDER BY a.attendance_date DESC,a.check_in_time DESC",new String[]{"Record ID","Member ID","Member","Date","Check-in"},id);}catch(Exception e){error("Could not load attendance",e);}}),button("Record check-in",()->{try{int id=Integer.parseInt(JOptionPane.showInputDialog(this,"Member ID:"));try(Connection c=DBConnection.getConnection();PreparedStatement s=c.prepareStatement("INSERT INTO attendance(member_id,attendance_date,check_in_time) VALUES(?,?,?)")){s.setInt(1,id);s.setDate(2,Date.valueOf(LocalDate.now()));s.setTime(3,Time.valueOf(LocalTime.now()));s.executeUpdate();log("Attendance recorded for member "+id);all.run();info("Check-in recorded.");}}catch(Exception e){error("Could not record attendance",e);}})),BorderLayout.SOUTH);all.run();return p;}

    private JPanel expiryPanel(){JPanel p=panel("Membership expiry","See active memberships, expired memberships, and memberships expiring in the next 7 days.");JTable t=new JTable();t.setRowHeight(24);t.setAutoCreateRowSorter(true);p.add(new JScrollPane(t),BorderLayout.CENTER);Runnable active=()->load(t,"SELECT ms.membership_id,m.member_id,m.full_name,ms.plan_name,ms.expiry_date,ms.fee FROM memberships ms JOIN members m ON m.member_id=ms.member_id WHERE ms.expiry_date>=CURDATE() ORDER BY ms.expiry_date",new String[]{"Membership ID","Member ID","Member","Plan","Expiry","Fee"});p.add(actions(button("Active",active),button("Expired",()->load(t,"SELECT ms.membership_id,m.member_id,m.full_name,ms.plan_name,ms.expiry_date,ms.fee FROM memberships ms JOIN members m ON m.member_id=ms.member_id WHERE ms.expiry_date<CURDATE() ORDER BY ms.expiry_date",new String[]{"Membership ID","Member ID","Member","Plan","Expiry","Fee"})),button("Expiring within 7 days",()->load(t,"SELECT ms.membership_id,m.member_id,m.full_name,ms.plan_name,ms.expiry_date,ms.fee FROM memberships ms JOIN members m ON m.member_id=ms.member_id WHERE ms.expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(),INTERVAL 7 DAY) ORDER BY ms.expiry_date",new String[]{"Membership ID","Member ID","Member","Plan","Expiry","Fee"}))),BorderLayout.SOUTH);active.run();return p;}

    private JPanel reportPanel(){JPanel p=panel("Reports & activity","Create this month's summary report or open the activity log saved in the data folder.");JTextArea out=new JTextArea();out.setFont(new Font(Font.MONOSPACED,Font.PLAIN,14));out.setEditable(false);p.add(new JScrollPane(out),BorderLayout.CENTER);p.add(actions(button("Generate monthly report",()->out.setText(generateReport())),button("View activity log",()->out.setText(readFile(Path.of("data","activity_log.txt")))),button("Open data folder",()->{try{Desktop.getDesktop().open(Path.of("data").toAbsolutePath().toFile());}catch(Exception e){error("Could not open data folder",e);}})),BorderLayout.SOUTH);return p;}
    private String generateReport(){YearMonth ym=YearMonth.now();String wh="MONTH(%s)=? AND YEAR(%s)=?";try{double newMembers=number("SELECT COUNT(*) FROM members WHERE "+String.format(wh,"joining_date","joining_date"),ym.getMonthValue(),ym.getYear());double income=number("SELECT IFNULL(SUM(amount),0) FROM payments WHERE status='Paid' AND "+String.format(wh,"payment_date","payment_date"),ym.getMonthValue(),ym.getYear());double visits=number("SELECT COUNT(*) FROM attendance WHERE "+String.format(wh,"attendance_date","attendance_date"),ym.getMonthValue(),ym.getYear());double sessions=number("SELECT COUNT(*) FROM personal_training WHERE "+String.format(wh,"session_date","session_date"),ym.getMonthValue(),ym.getYear());double total=number("SELECT COUNT(*) FROM members");double active=number("SELECT COUNT(*) FROM memberships WHERE expiry_date>=CURDATE()");String report="GYM MONTHLY REPORT — "+ym+"\n\nTotal members: "+(int)total+"\nNew members this month: "+(int)newMembers+"\nActive memberships: "+(int)active+"\nAttendance this month: "+(int)visits+"\nTraining sessions: "+(int)sessions+"\nPaid income this month: ₹"+String.format("%.2f",income)+"\n";Path path=Path.of("data","report_"+ym.getYear()+"_"+String.format("%02d",ym.getMonthValue())+".txt");Files.createDirectories(path.getParent());Files.writeString(path,report);log("Generated report "+path);return report+"\nSaved to "+path;}catch(Exception e){error("Could not generate monthly report",e);return "";}}
    private double number(String sql,Object...params)throws SQLException{try(Connection c=DBConnection.getConnection();PreparedStatement s=c.prepareStatement(sql)){bind(s,params);try(ResultSet r=s.executeQuery()){r.next();return r.getDouble(1);}}}
    private String tableText(String sql)throws SQLException{StringBuilder b=new StringBuilder();try(Connection c=DBConnection.getConnection();PreparedStatement s=c.prepareStatement(sql);ResultSet r=s.executeQuery()){while(r.next())b.append(r.getInt(1)).append(" — ").append(r.getString(2)).append(" ( ").append(r.getString(3)).append(" )\n");}return b.toString();}
    private void log(String message){try{Path path=Path.of("data","activity_log.txt");Files.createDirectories(path.getParent());Files.writeString(path,java.time.LocalDateTime.now().withNano(0)+" - "+message+System.lineSeparator(),java.nio.file.StandardOpenOption.CREATE,java.nio.file.StandardOpenOption.APPEND);}catch(IOException e){error("Could not write activity log",e);}}
    private String readFile(Path p){try{return Files.exists(p)?Files.readString(p):"No activity log found yet.";}catch(IOException e){error("Could not read "+p,e);return "";}}
    private static void bind(PreparedStatement s,Object...p)throws SQLException{for(int i=0;i<p.length;i++)s.setObject(i+1,p[i]);}
    private static String req(String v,String label){if(v==null||v.trim().isEmpty())throw new IllegalArgumentException(label+" cannot be empty.");return v.trim();}
    private void info(String msg){JOptionPane.showMessageDialog(this,msg,"Gym Desk",JOptionPane.INFORMATION_MESSAGE);}
    private void error(String title,Exception e){JOptionPane.showMessageDialog(this,title+":\n"+(e.getMessage()==null?e.toString():e.getMessage()),"Gym Desk",JOptionPane.ERROR_MESSAGE);}
}
