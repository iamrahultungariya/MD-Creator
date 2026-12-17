export interface EditOperation {
  id: string;
  type: 'replace';
  target: {
    sectionId: string;
    originalText: string;
  };
  replacement: string;
  reason: string;
}

export interface EditProposal {
  type: 'edit_proposal';
  documentId: string;
  baseRevision: number;
  summary: string;
  operations: EditOperation[];
}

export interface EditValidationResult {
  valid: boolean;
  proposal?: EditProposal;
  errors: string[];
}

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.length > 0;
}

/**
 * Validates a structured edit proposal against strict runtime schema, document identity,
 * exact source anchors, and non-overlapping target spans.
 */
export function validateEditProposal(
  raw: unknown,
  expectedDocumentId: string,
  documentContent: string,
  expectedRevision?: number
): EditValidationResult {
  const errors: string[] = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: ['root: Expected edit_proposal object.'] };
  }

  const obj = raw as Record<string, unknown>;
  if (obj.type !== 'edit_proposal') {
    errors.push('type: Expected "edit_proposal".');
  }
  if (!isNonEmptyString(obj.documentId)) {
    errors.push('documentId: Expected non-empty string.');
  }
  if (
    typeof obj.baseRevision !== 'number' ||
    !Number.isInteger(obj.baseRevision) ||
    obj.baseRevision < 0
  ) {
    errors.push('baseRevision: Expected non-negative integer.');
  }
  if (!isNonEmptyString(obj.summary)) {
    errors.push('summary: Expected non-empty string.');
  }
  if (!Array.isArray(obj.operations) || obj.operations.length < 1 || obj.operations.length > 20) {
    errors.push('operations: Expected 1 to 20 edit operations.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const proposal = obj as unknown as EditProposal;

  if (proposal.documentId !== expectedDocumentId) {
    errors.push(
      `Document mismatch: expected "${expectedDocumentId}", got "${proposal.documentId}".`
    );
  }

  if (typeof expectedRevision === 'number' && proposal.baseRevision !== expectedRevision) {
    errors.push(`Stale revision: expected ${expectedRevision}, got ${proposal.baseRevision}.`);
  }

  const occupiedRanges: Array<{ start: number; end: number; id: string }> = [];

  for (let idx = 0; idx < proposal.operations.length; idx++) {
    const op = proposal.operations[idx] as unknown as Record<string, unknown>;
    if (!op || typeof op !== 'object') {
      errors.push(`operations[${idx}]: Expected object.`);
      continue;
    }
    if (!isNonEmptyString(op.id)) {
      errors.push(`operations[${idx}].id: Expected non-empty string.`);
      continue;
    }
    if (op.type !== 'replace') {
      errors.push(`Operation "${op.id}": Unsupported type "${String(op.type)}".`);
      continue;
    }
    const target = op.target as Record<string, unknown> | undefined;
    if (!target || typeof target !== 'object' || !isNonEmptyString(target.sectionId) || !isNonEmptyString(target.originalText)) {
      errors.push(`Operation "${op.id}": Invalid target sectionId or originalText.`);
      continue;
    }
    if (typeof op.replacement !== 'string' || !isNonEmptyString(op.reason)) {
      errors.push(`Operation "${op.id}": Invalid replacement or reason.`);
      continue;
    }

    const anchor = target.originalText;
    const firstIdx = documentContent.indexOf(anchor);
    if (firstIdx === -1) {
      errors.push(`Operation "${op.id}": originalText anchor not found in document.`);
      continue;
    }

    const secondIdx = documentContent.indexOf(anchor, firstIdx + 1);
    if (secondIdx !== -1) {
      errors.push(
        `Operation "${op.id}": originalText anchor is ambiguous (matches multiple locations).`
      );
      continue;
    }

    const endIdx = firstIdx + anchor.length;
    const overlap = occupiedRanges.find((r) => firstIdx < r.end && endIdx > r.start);
    if (overlap) {
      errors.push(`Operation "${op.id}" overlaps with operation "${overlap.id}".`);
      continue;
    }

    occupiedRanges.push({ start: firstIdx, end: endIdx, id: op.id });
  }

  return {
    valid: errors.length === 0,
    proposal: errors.length === 0 ? proposal : undefined,
    errors,
  };
}
