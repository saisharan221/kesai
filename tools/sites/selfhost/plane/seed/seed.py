# Fictional seed for the local Plane teardown. Run by up.sh through `manage.py shell`.
# Everything here is made up: the workspace (Fernhill Labs), its projects, people
# (@example.com addresses), work items, cycles, modules and comments. No real brands or people.
# Idempotent: does nothing when the Kesai workspace already exists.
import datetime as dt
import secrets

from django.utils import timezone

from plane.db.models import (
    DEFAULT_STATES,
    Cycle,
    CycleIssue,
    Issue,
    IssueAssignee,
    IssueComment,
    IssueLabel,
    Label,
    Module,
    ModuleIssue,
    ModuleMember,
    Profile,
    Project,
    ProjectUserProperty,
    ProjectIdentifier,
    ProjectMember,
    State,
    User,
    Workspace,
    WorkspaceMember,
)
from plane.license.models import Instance, InstanceAdmin

ADMIN_EMAIL = "mara@fernhill.example.com"
ADMIN_PASSWORD = "kesai-plane-local-only"  # loopback only, never a real account
SLUG = "fernhill"

TODAY = timezone.now().date()

# Fixed ids, so capture routes stay the same across re-seeds.
PROJECT_IDS = {
    "ORB": "00000000-0000-4000-8000-00000000b001",
    "HRB": "00000000-0000-4000-8000-00000000b002",
    "LAN": "00000000-0000-4000-8000-00000000b003",
}
CYCLE_IDS = {
    "Sprint 14": "00000000-0000-4000-8000-00000000c014",
    "Sprint 15": "00000000-0000-4000-8000-00000000c015",
    "Sprint 16": "00000000-0000-4000-8000-00000000c016",
}
MODULE_IDS = {
    "Offline sync": "00000000-0000-4000-8000-00000000d001",
    "Onboarding v2": "00000000-0000-4000-8000-00000000d002",
    "Push notifications": "00000000-0000-4000-8000-00000000d003",
    "Map view": "00000000-0000-4000-8000-00000000d004",
}


def day(offset):
    return TODAY + dt.timedelta(days=offset)


def run():
    # Instance: registered locally (no version check against GitHub), telemetry off.
    instance = Instance.objects.first()
    if instance is None:
        instance = Instance.objects.create(
            instance_name="Fernhill Labs (local)",
            instance_id=secrets.token_hex(12),
            current_version="1.5.1",
            latest_version="1.5.1",
            last_checked_at=timezone.now(),
            is_telemetry_enabled=False,
            is_support_required=False,
            is_setup_done=True,
            is_signup_screen_visited=True,
            is_verified=True,
        )
    else:
        Instance.objects.filter(pk=instance.pk).update(
            is_telemetry_enabled=False, is_support_required=False, is_setup_done=True
        )

    if Workspace.objects.filter(slug=SLUG).exists():
        print("seed: fernhill workspace exists, nothing to do")
        return

    people = [
        ("Mara", "Ilves", ADMIN_EMAIL, "mara"),
        ("Teo", "Brandt", "teo@fernhill.example.com", "teo"),
        ("Priya", "Nandakumar", "priya@fernhill.example.com", "priya"),
        ("Jun", "Okafor", "jun@fernhill.example.com", "jun"),
        ("Sela", "Rowan", "sela@fernhill.example.com", "sela"),
        ("Ilya", "Marsh", "ilya@fernhill.example.com", "ilya"),
    ]
    users = []
    for first, last, email, handle in people:
        user = User.objects.filter(email=email).first()
        if user is None:
            user = User.objects.create(
                email=email,
                username=handle,
                first_name=first,
                last_name=last,
                display_name=handle,
                is_active=True,
                is_email_verified=True,
                is_password_autoset=False,
            )
            user.set_password(ADMIN_PASSWORD)
            user.save()
        users.append(user)
    mara, teo, priya, jun, sela, ilya = users
    InstanceAdmin.objects.get_or_create(user=mara, instance=instance, defaults={"role": 20, "is_verified": True})

    ws = Workspace.objects.create(name="Fernhill Labs", slug=SLUG, owner=mara, organization_size="11-50")
    for user in users:
        WorkspaceMember.objects.create(workspace=ws, member=user, role=20 if user == mara else 15)
        profile, _ = Profile.objects.get_or_create(user=user)
        profile.is_onboarded = True
        profile.is_tour_completed = True
        profile.last_workspace_id = ws.id
        profile.onboarding_step = {
            "profile_complete": True,
            "workspace_create": True,
            "workspace_invite": True,
            "workspace_join": True,
        }
        profile.save()

    def project(pid, emoji, name, identifier, description, lead, members):
        p = Project.objects.create(
            id=pid,
            workspace=ws,
            name=name,
            identifier=identifier,
            description=description,
            network=2,
            project_lead=lead,
            created_by=mara,
            cycle_view=True,
            module_view=True,
            page_view=True,
            intake_view=False,
            logo_props={"in_use": "emoji", "emoji": {"value": emoji}},
        )
        ProjectIdentifier.objects.create(workspace=ws, project=p, name=identifier)
        for user in members:
            ProjectMember.objects.create(
                project=p, workspace=ws, member=user, role=20 if user in (mara, lead) else 15
            )
            # Work items open grouped by state, newest first (Plane's own default is ungrouped).
            props, _ = ProjectUserProperty.objects.get_or_create(project=p, workspace=ws, user=user)
            props.display_filters = {**props.display_filters, "group_by": "state", "layout": "list"}
            props.save()
        states = {}
        for s in DEFAULT_STATES:
            states[s["name"]] = State.objects.create(
                name=s["name"],
                color=s["color"],
                project=p,
                workspace=ws,
                sequence=s["sequence"],
                group=s["group"],
                default=s.get("default", False),
                created_by=mara,
            )
        # One extra state, so the state dropdown shows two in the started group.
        states["In Review"] = State.objects.create(
            name="In Review", color="#6E56CF", project=p, workspace=ws, sequence=40000,
            group="started", created_by=mara,
        )
        return p, states

    orbit, orbit_states = project(
        PROJECT_IDS["ORB"], "128241", "Orbit Mobile", "ORB", "The Fernhill field app for iOS and Android.", teo, users
    )
    harbor, _ = project(PROJECT_IDS["HRB"], "9875", "Harbor API", "HRB", "Public REST API and webhooks.", jun, [mara, jun, priya, ilya])
    lantern, _ = project(PROJECT_IDS["LAN"], "128367", "Lantern Docs", "LAN", "Help centre and developer guides.", sela, [mara, sela, teo])

    label_specs = [
        ("Bug", "#E5484D"),
        ("Feature", "#3E63DD"),
        ("Design", "#D6409F"),
        ("Performance", "#F76B15"),
        ("Accessibility", "#12A594"),
        ("Tech debt", "#8E8C99"),
        ("Offline", "#0090FF"),
    ]
    labels = {
        name: Label.objects.create(name=name, color=color, project=orbit, workspace=ws, created_by=mara)
        for name, color in label_specs
    }

    cycles = {
        "Sprint 14": Cycle.objects.create(
            id=CYCLE_IDS["Sprint 14"],
            name="Sprint 14", description="Sync engine and sign-in.", start_date=timezone.now() - dt.timedelta(days=21),
            end_date=timezone.now() - dt.timedelta(days=8), project=orbit, workspace=ws, owned_by=teo, created_by=teo,
        ),
        "Sprint 15": Cycle.objects.create(
            id=CYCLE_IDS["Sprint 15"],
            name="Sprint 15", description="Offline mode beta and crash fixes.",
            start_date=timezone.now() - dt.timedelta(days=6), end_date=timezone.now() + dt.timedelta(days=8),
            project=orbit, workspace=ws, owned_by=teo, created_by=teo,
        ),
        "Sprint 16": Cycle.objects.create(
            id=CYCLE_IDS["Sprint 16"],
            name="Sprint 16", description="Release polish for 3.2.", start_date=timezone.now() + dt.timedelta(days=9),
            end_date=timezone.now() + dt.timedelta(days=22), project=orbit, workspace=ws, owned_by=teo, created_by=teo,
        ),
    }
    modules = {}
    for name, status, lead, start, target, members in [
        ("Offline sync", "in-progress", priya, -20, 18, [priya, jun]),
        ("Onboarding v2", "planned", sela, 5, 40, [sela, teo]),
        ("Push notifications", "backlog", ilya, None, None, [ilya]),
        ("Map view", "completed", jun, -60, -10, [jun, priya]),
    ]:
        m = Module.objects.create(
            id=MODULE_IDS[name], name=name, status=status, lead=lead, project=orbit, workspace=ws, created_by=mara,
            start_date=day(start) if start is not None else None,
            target_date=day(target) if target is not None else None,
        )
        for member in members:
            ModuleMember.objects.create(module=m, member=member, project=orbit, workspace=ws)
        modules[name] = m

    # (name, state, priority, assignees, labels, start, due, cycle, module)
    items = [
        ("Sync queue drops edits made while the app is backgrounded", "In Progress", "urgent", [priya], ["Bug", "Offline"], -4, 2, "Sprint 15", "Offline sync"),
        ("Show a banner when the device is offline", "Todo", "high", [sela], ["Feature", "Offline", "Design"], -1, 5, "Sprint 15", "Offline sync"),
        ("Conflict screen for edits made on two devices", "In Review", "high", [priya, jun], ["Feature", "Offline"], -6, 1, "Sprint 15", "Offline sync"),
        ("Crash when rotating the map on tablets", "In Progress", "urgent", [jun], ["Bug"], -3, 0, "Sprint 15", "Map view"),
        ("VoiceOver reads the task count twice", "Todo", "medium", [sela], ["Accessibility", "Bug"], None, 6, "Sprint 15", None),
        ("Cold start takes 4 s on older phones", "Backlog", "high", [ilya], ["Performance"], None, None, None, None),
        ("Retry uploads with exponential backoff", "Done", "medium", [priya], ["Offline"], -18, -9, "Sprint 14", "Offline sync"),
        ("Magic-link sign-in on Android", "Done", "high", [teo], ["Feature"], -20, -10, "Sprint 14", None),
        ("Remove the legacy image cache", "Backlog", "low", [], ["Tech debt"], None, None, None, None),
        ("Welcome checklist for new crews", "Todo", "medium", [sela, teo], ["Feature", "Design"], 9, 20, "Sprint 16", "Onboarding v2"),
        ("Empty state for a crew with no jobs", "Backlog", "low", [sela], ["Design"], None, 24, "Sprint 16", "Onboarding v2"),
        ("Badge count on the app icon", "Backlog", "none", [ilya], ["Feature"], None, None, None, "Push notifications"),
        ("Quiet hours for job reminders", "Todo", "medium", [ilya], ["Feature"], 3, 12, "Sprint 15", "Push notifications"),
        ("Dark map tiles follow the system theme", "In Review", "low", [jun], ["Design"], -2, 3, "Sprint 15", "Map view"),
        ("Larger tap targets on the job card", "Cancelled", "low", [], ["Accessibility", "Design"], None, None, None, None),
        ("Profile photo upload fails over 5 MB", "Todo", "high", [teo], ["Bug"], 0, 4, "Sprint 15", None),
        ("Cache job attachments for offline viewing", "Backlog", "medium", [priya], ["Offline", "Performance"], 1, 9, "Sprint 15", "Offline sync"),
        ("Pin favourite job sites to the top", "Done", "none", [jun], ["Feature"], -40, -25, None, "Map view"),
    ]
    descriptions = {
        "Cache job attachments for offline viewing": (
            "<p>Crews lose signal on site and can no longer open the photos and PDFs attached to a job.</p>"
            "<h3>Scope</h3><ul><li><p>Download attachments of today's jobs on Wi-Fi.</p></li>"
            "<li><p>Show a badge on attachments that are available offline.</p></li>"
            "<li><p>Cap the cache at 500 MB and evict the oldest jobs first.</p></li></ul>"
        ),
        "Sync queue drops edits made while the app is backgrounded": (
            "<p>When the app is sent to the background during a sync, edits made in the last few seconds "
            "never reach the server.</p><h3>Steps</h3><ol><li><p>Edit a job's notes while offline.</p></li>"
            "<li><p>Go back online and switch apps within two seconds.</p></li><li><p>Reopen the job on the web.</p></li></ol>"
            "<p>Expected: the note is there. Actual: the old note shows.</p>"
        ),
    }
    created = {}
    for i, (name, state, priority, assignees, item_labels, start, due, cycle, module) in enumerate(items):
        html = descriptions.get(name, "<p>" + name + ".</p>")
        issue = Issue.objects.create(
            name=name, project=orbit, workspace=ws, state=orbit_states[state], priority=priority,
            start_date=day(start) if start is not None else None,
            target_date=day(due) if due is not None else None,
            description_html=html, created_by=[mara, teo, priya][i % 3],
        )
        for user in assignees:
            IssueAssignee.objects.create(issue=issue, assignee=user, project=orbit, workspace=ws, created_by=mara)
        for label in item_labels:
            IssueLabel.objects.create(issue=issue, label=labels[label], project=orbit, workspace=ws, created_by=mara)
        if cycle:
            CycleIssue.objects.create(issue=issue, cycle=cycles[cycle], project=orbit, workspace=ws, created_by=teo)
        if module:
            ModuleIssue.objects.create(issue=issue, module=modules[module], project=orbit, workspace=ws, created_by=mara)
        created[name] = issue

    first = created["Cache job attachments for offline viewing"]
    for author, text in [
        (priya, "The 500 MB cap covers about two weeks of jobs for the busiest crew in the pilot."),
        (jun, "Could we reuse the photo upload queue's Wi-Fi check? It already knows when we are on a metered link."),
    ]:
        IssueComment.objects.create(
            issue=first, project=orbit, workspace=ws, actor=author, created_by=author,
            comment_html="<p>" + text + "</p>",
        )

    for name, state, priority in [
        ("Rate limit headers on every response", "In Progress", "high"),
        ("Webhook signatures with rotating secrets", "Todo", "urgent"),
        ("Pagination cursor expires too early", "Backlog", "medium"),
    ]:
        Issue.objects.create(
            name=name, project=harbor, workspace=ws, priority=priority,
            state=State.objects.get(project=harbor, name=state), created_by=jun,
        )
    for name in ["Getting started guide for crew leads", "Explain offline sync limits"]:
        Issue.objects.create(name=name, project=lantern, workspace=ws, priority="low", created_by=sela)
    print("seed: Fernhill Labs created")


run()
