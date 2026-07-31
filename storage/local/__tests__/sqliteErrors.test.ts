import {
  isUniqueConstraintError,
  userFacingErrorMessage,
} from '../sqliteErrors';

describe('isUniqueConstraintError (ticket 04d)', () => {
  it('detects classic SQLite UNIQUE failures', () => {
    expect(
      isUniqueConstraintError(new Error('UNIQUE constraint failed: tags.name')),
    ).toBe(true);
    expect(
      isUniqueConstraintError(
        new Error('Error: UNIQUE constraint failed: payees.user_id, payees.name'),
      ),
    ).toBe(true);
    expect(
      isUniqueConstraintError(new Error('unique constraint failed')),
    ).toBe(true);
  });

  it('detects extended result codes and PRIMARY KEY uniqueness', () => {
    expect(
      isUniqueConstraintError(new Error('SQLITE_CONSTRAINT_UNIQUE: …')),
    ).toBe(true);
    expect(
      isUniqueConstraintError(
        new Error('SQLITE_CONSTRAINT_PRIMARYKEY: …'),
      ),
    ).toBe(true);
    expect(
      isUniqueConstraintError(
        new Error('CONSTRAINT failed: PRIMARY KEY must be unique'),
      ),
    ).toBe(true);
  });

  it('detects app unique index names when present in the message', () => {
    expect(
      isUniqueConstraintError(
        new Error('constraint failed: idx_accounts_user_name'),
      ),
    ).toBe(true);
    expect(
      isUniqueConstraintError(
        new Error('constraint failed: idx_account_types_user_name'),
      ),
    ).toBe(true);
  });

  it('does not treat FK / CHECK / bare constraint as unique name clash', () => {
    expect(
      isUniqueConstraintError(
        new Error('FOREIGN KEY constraint failed'),
      ),
    ).toBe(false);
    expect(
      isUniqueConstraintError(new Error('CHECK constraint failed: amount')),
    ).toBe(false);
    expect(
      isUniqueConstraintError(new Error('NOT NULL constraint failed: name')),
    ).toBe(false);
    expect(
      isUniqueConstraintError(new Error('SQLITE_CONSTRAINT_FOREIGNKEY')),
    ).toBe(false);
    expect(isUniqueConstraintError(new Error('constraint failed'))).toBe(
      false,
    );
    expect(isUniqueConstraintError(new Error('disk I/O error'))).toBe(false);
  });
});

describe('userFacingErrorMessage', () => {
  it('prefers Error.message when present', () => {
    expect(userFacingErrorMessage(new Error('Saved failed'), 'fallback')).toBe(
      'Saved failed',
    );
    expect(userFacingErrorMessage('nope', 'fallback')).toBe('fallback');
  });
});
