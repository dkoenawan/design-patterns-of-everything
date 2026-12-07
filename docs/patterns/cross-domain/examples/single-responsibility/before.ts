// ── Before: one class, four reasons to change ─────────────
// Credentials, profile storage, the welcome email and the audit
// trail all live in UserService. A change requested by marketing
// sits in the same method as the database write.

interface User {
  email: string;
  displayName?: string;
}

class UserService {
  private users: User[] = [];
  private audit: string[] = [];

  register(email: string, password: string, displayName?: string) {
    const hash = 'h:' + password.split('').reverse().join('');  // auth concern
    const user = { email, displayName };

    // email concern, changed by marketing to personalise the greeting
    const body = `Welcome aboard, ${displayName!.toUpperCase()}!`;
    console.log(`  sent: "${body}"`);

    this.users.push(user);                                       // profile concern
    this.audit.push(`registered ${email} (${hash.length} char hash)`); // audit concern
  }

  report() {
    console.log(`  users: ${this.users.length}, audit entries: ${this.audit.length}`);
  }
}

const service = new UserService();

console.log('── register ada (has a display name)');
service.register('ada@example.com', 'pw-1', 'Ada');
service.report();

console.log('\n── register grace (no display name)');
try {
  service.register('grace@example.com', 'pw-2');
} catch (e) {
  console.log(`  registration failed: ${(e as Error).message}`);
}
service.report();
console.log('\na template change stopped the user from being saved or audited');
