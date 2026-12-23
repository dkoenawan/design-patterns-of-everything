// ── After: one unit per reason to change ──────────────────
// Each service owns one concern. RegistrationFlow only decides
// the order of steps and which of them are required.

interface User {
  email: string;
  displayName?: string;
}

class AuthService {
  hash(password: string) {
    return 'h:' + password.split('').reverse().join('');
  }
}

class UserProfileService {
  readonly users: User[] = [];
  save(user: User) { this.users.push(user); }
}

class EmailService {
  // Owned by marketing: the only file their greeting change touches.
  welcomeBody(user: User) {
    return `Welcome aboard, ${user.displayName!.toUpperCase()}!`;
  }
}

class AuditService {
  readonly entries: string[] = [];
  log(event: string) { this.entries.push(event); }
}

// ── 1. Unit test for the email concern alone ──────────────
// No database, no hashing, no audit log to set up.
console.log('── EmailService test');
const email = new EmailService();
for (const user of [{ email: 'a@x', displayName: 'Ada' }, { email: 'g@x' }]) {
  try {
    console.log(`  pass: "${email.welcomeBody(user)}"`);
  } catch (e) {
    console.log(`  FAIL for ${user.email}: ${(e as Error).message}`);
  }
}

// ── 2. Registration with the same unfixed template ────────
class RegistrationFlow {
  constructor(
    private auth: AuthService,
    private profiles: UserProfileService,
    private mail: EmailService,
    private audit: AuditService,
  ) {}

  register(email: string, password: string, displayName?: string) {
    const hash = this.auth.hash(password);
    const user = { email, displayName };
    this.profiles.save(user);
    this.audit.log(`registered ${email} (${hash.length} char hash)`);
    try {
      console.log(`  sent: "${this.mail.welcomeBody(user)}"`);
    } catch {
      console.log(`  welcome email deferred for ${email}`);
    }
  }
}

const profiles = new UserProfileService();
const audit = new AuditService();
const flow = new RegistrationFlow(new AuthService(), profiles, email, audit);

console.log('\n── register ada and grace');
flow.register('ada@example.com', 'pw-1', 'Ada');
flow.register('grace@example.com', 'pw-2');
console.log(`  users: ${profiles.users.length}, audit entries: ${audit.entries.length}`);
console.log('\nthe template bug was caught in isolation and did not block registration');
