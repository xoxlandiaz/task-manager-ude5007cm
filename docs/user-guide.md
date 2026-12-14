# Crewdo User Guide

Crewdo is a web application for small teams to plan projects, assign tasks and track them on a shared board. This guide explains how to use the deployed application. For running it on your own computer, see the Installation Guide (`docs/install-guide.md`).

**Live application:** https://task-manager-ude5007cm.vercel.app

The application runs in any modern browser on a computer, tablet or phone. No installation is needed.

> **Note.** The API runs on a free Render plan, which sleeps after 15 minutes without traffic. If the first action after a pause takes up to a minute, wait for it to finish; the following actions are fast.

## 1. Creating an account and logging in

1. Open the live application and choose **Sign up**.
2. Enter your full name, email address and a password of at least 8 characters, then repeat the password in **Confirm password**.
3. Select **Create account**. You are logged in and taken to **My projects**.

To log in later, choose **Log in** and enter your email and password. After 10 failed attempts within 15 minutes, logging in from the same network is blocked for a while; wait and try again.

Your session lasts one day. After that, or after a password change, you are asked to log in again.

## 2. Projects

The **My projects** page lists every project you own or are a member of.

- **Create a project:** select **New project**, enter a name (and an optional description) and select **Create project**. You become the project's **owner**.
- **Find a project:** type in **Search projects…**, or filter the list by role with **All**, **Owner** or **Member**.
- **Open a project:** select its card to open the project board.

### Editing and deleting a project (owner only)

On the project page, open **Edit project** to change the name or description and select **Save**. **Delete project** removes the project together with all its tasks and comments; you are asked to confirm first. This cannot be undone.

## 3. Members and roles

Each project has two roles:

| Action | Owner | Member |
|---|---|---|
| View the board, tasks and comments | Yes | Yes |
| Create, edit and move tasks | Yes | Yes |
| Comment on tasks | Yes | Yes |
| Delete a task | Yes | Only tasks they created |
| Delete a comment | Yes | Only their own comments |
| Edit or delete the project | Yes | No |
| Add or remove members | Yes | No (can only leave) |

- **Add a member (owner):** open **Members**, type the person's email under **Add by email** and select **Add**. The person must already have a Crewdo account.
- **Remove a member (owner):** open **Members** and select **Remove** next to the person. Their tasks stay in the project and become unassigned.
- **Leave a project (member):** open **Members** and select **Leave project**.

## 4. Working with tasks

The project board has three columns: **To do**, **In progress** and **Done**.

![The project board at desktop width (three columns) and at mobile width (one column)](screenshots/fig7-board.png)

- **Add a task:** select **+ Add task**, fill in the **Title** (required) and, if needed, **Description**, **Status**, **Priority** (low, medium or high), **Assignee** and **Due date**, then select **Add task**.
- **Move a task:** drag its card to another column. The new status is saved at once. If dragging does not work on your phone, open the task and change its **Status** instead.
- **Filter the board:** use **All**, **Assigned to me**, **High priority** or **Overdue** above the board.
- **Overdue tasks** are marked with a badge when the due date has passed and the task is not done.

### Task details

Select a task card to open its page. There you can:

- change **Status**, **Priority**, **Assignee** and **Due date** and select **Save changes**;
- select **Edit** to change the title and description;
- read the discussion and add your own message under **Add a comment** with **Post comment**;
- select **Delete task** to remove the task and its comments after confirming.

If a form contains a mistake, for example an empty title or an impossible date, a message appears next to the field and nothing is saved until it is corrected.

## 5. My tasks

**My tasks** collects every task assigned to you across all projects. Use **Open**, **Overdue**, **Done** or **All** to filter the list, and select a task to open its details.

## 6. Profile and password

On the **Profile** page you can:

- change your **Name** and select **Save**;
- change your password under **Change password** by entering the current password and the new one twice.

Changing the password logs you out on all other devices and browsers, because all older sessions stop working.

## 7. Dark theme and logging out

- Use the theme switch in the top bar to change between the light and dark theme. Your choice is remembered on this device.
- Select **Log out** in the top bar to end the session on this device.

## 8. Troubleshooting

| Problem | What to do |
|---|---|
| The first action takes a long time | The free API server is waking up; wait up to a minute. |
| Login is refused after several failed attempts | The limit of 10 failed attempts in 15 minutes was reached; wait, then try again. |
| You are sent back to the login page | The session expired or the password was changed; log in again. |
| A person cannot be added to a project | They must sign up first, with the same email you enter. |
| A project or task has disappeared | The owner may have deleted it, or you were removed from the project. |
