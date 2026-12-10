# Crewdo user guide

> **Draft.** Rewrite in your own words before submission and declare AI use.

Crewdo is a web app for planning small team projects. Each project has a board with three columns (To do, In progress, Done), a list of members, and tasks with comments.

Open it at **https://task-manager-ude5007cm.vercel.app**. It works in any current browser on a computer or a phone. You do not need to install anything.

The first request after a quiet period can take up to a minute, because the free server goes to sleep when nobody uses it. After that, pages load normally.

## 1. Create an account and log in

1. On the start page, click **Sign up** (or **Get started free**).
2. Enter your name, email and a password, then repeat the password.
   - The name can be up to 100 characters.
   - The password needs at least 8 characters. Very long passwords (over 72 bytes, roughly 72 Latin letters) are refused.
   - Each email can have only one account.
3. Click **Create account**. You are logged in and taken to **My projects**.

Next time, click **Log in** and enter your email and password. If you type the wrong password many times in a row, Crewdo stops accepting login attempts from your network for 15 minutes.

To log out, open the menu with your name in the top bar and choose **Log out**.

## 2. Projects

**My projects** shows every project you own or belong to.

- **Create a project.** Click **+ New project**, enter a name (up to 150 characters) and, if you want, a description, then click **Create project**. You become the project's **Owner**.
- **Find a project.** Type in **Search projects…** to filter the list by name. The filter buttons show **All** projects, only those where you are **Owner**, or only those where you are a **Member**.
- **Open a project.** Click its card to see the board.

### Owner and member

| Action | Owner | Member |
|---|---|---|
| See the board, add and edit tasks, comment | yes | yes |
| Rename the project or change its description | yes | no |
| Add or remove members | yes | no |
| Delete the project | yes | no |
| Leave the project | no | yes |

### Members

On the project page, the **Members** panel lists everyone in the project.

- To add someone, the owner types their email in **Add by email** and clicks **Add**. The person must already have a Crewdo account.
- The owner can remove any member. A member can only remove themselves, with **Leave project**.

### Edit or delete a project

The owner can click **Edit** to change the name and description, or **Delete project** to remove it. Deleting a project also deletes all of its tasks and comments. Crewdo asks you to confirm first, and this cannot be undone.

## 3. Tasks on the board

Each task card shows its title, priority, due date and the person responsible.

- **Add a task.** Click **Add task** and enter a title (up to 200 characters). You can also fill in:
  - a description (up to 5000 characters);
  - a priority: low, medium or high;
  - a due date;
  - an assignee, who must be a member of the project.

  New tasks start in **To do**.
- **Move a task.** Drag the card to another column. On a phone, or if you use the keyboard, use the **←** and **→** buttons on the card instead. The card moves at once. If the server refuses the change (for example, you lost access to the project), the card goes back.
- **Open a task.** Click the task title to see all its details and comments.

### Task page

- Change **Status**, **Priority**, **Assignee** or **Due date** in the properties form, then click **Save changes**.
- Click **Edit** to change the title or description.
- **Delete task** is available to the person who created the task and to the project owner. Crewdo asks you to confirm first.

## 4. Comments

At the bottom of the task page, type in **Add a comment** and click **Post comment**. A comment can be up to 2000 characters. Comments are shown as plain text, so any HTML you type appears as written.

You can delete your own comments. The project owner can delete any comment in the project.

## 5. My tasks

**My tasks** in the top bar lists every task assigned to you, across all your projects. Open tasks come first, sorted by due date. Use the filter buttons to see **Open** tasks, **Overdue** ones, **Done** ones, or **All**. Click a task to open it.

## 6. Profile

Open **Profile** from the menu with your name.

- **Name.** Change it and click **Save**. The new name appears straight away everywhere.
- **Password.** Enter your **Current password**, the **New password** and **Repeat new password**, then click **Change password**. You stay logged in on this device. Every other device where you were logged in is logged out, so if someone else knew your old password, they lose access.

## 7. Light and dark theme

The moon/sun button in the top bar switches between the light and dark theme. Crewdo remembers your choice on this device. Until you choose, it follows your system setting.

## 8. Messages you may see

| Message | What it means | What to do |
|---|---|---|
| A red note under a field | That field is empty, too long or in the wrong format | Correct the field and submit again |
| You are taken back to the login page | Your session has ended: it expired, or you changed your password on another device | Log in again |
| "You are not a member of this project" | You were removed from the project, or the link belongs to someone else's project | Ask the owner to add you |
| "... does not exist" | The project or task was deleted | Go back to **My projects** |
| "Too many … Try again in 15 minutes" | Too many failed logins, sign-ups or password changes from your network | Wait 15 minutes and try again |
| A network error | No internet, or the server is waking up | Check your connection and try again in a minute |

## 9. Privacy and security

- Passwords are stored only as bcrypt hashes. Nobody, including the developer, can read them.
- All traffic between your browser and Crewdo is encrypted (HTTPS).
- Only members of a project can see its tasks and comments.
- Your login is kept in this browser's local storage. On a shared computer, always **Log out** when you finish.
