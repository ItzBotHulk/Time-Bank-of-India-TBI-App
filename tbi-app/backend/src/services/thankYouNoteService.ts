import { dataStore } from '../data/store';
import { ThankYouNote } from '../models/types';

export class ThankYouNoteService {
  /**
   * Adds a thank-you note from a senior or authorized family member for a completed visit.
   * Enforces: completed visit, 1 note per visit, text <= 200 chars.
   */
  public static addThankYouNote(params: {
    visitId: string;
    senderUserId: string;
    text: string;
    presetKey?: string;
  }): ThankYouNote {
    const { visitId, senderUserId, text, presetKey } = params;

    if (!text || text.trim().length === 0) {
      throw new Error('Thank-you note text cannot be empty.');
    }

    if (text.trim().length > 200) {
      throw new Error('Thank-you note cannot exceed 200 characters.');
    }

    const visit = dataStore.getVisitById(visitId);
    if (!visit) {
      throw new Error('Visit not found.');
    }

    if (visit.status !== 'completed') {
      throw new Error('Thank-you notes can only be sent for completed visits.');
    }

    // Check authorization: sender must be the senior or linked family member with consent
    const sender = dataStore.getUserById(senderUserId);
    if (!sender) {
      throw new Error('Sender user not found.');
    }

    const isSenior = sender.id === visit.seniorId;
    const isLinkedFamily =
      sender.roles?.includes('family') &&
      sender.familySeniorId === visit.seniorId;

    if (!isSenior && !isLinkedFamily) {
      throw new Error('Only the senior or authorized family member of this visit can send a thank-you note.');
    }

    // Constraint: only 1 note per visit
    const existing = dataStore.getThankYouNotes({ visitId });
    if (existing.length > 0) {
      throw new Error('A thank-you note has already been submitted for this visit.');
    }

    const noteId = `ty-${Date.now()}`;
    const seniorUser = dataStore.getUserById(visit.seniorId);

    const note: ThankYouNote = {
      id: noteId,
      visitId,
      fromSeniorId: visit.seniorId,
      fromSeniorName: seniorUser?.name || 'Senior Member',
      toVolunteerId: visit.volunteerId,
      text: text.trim(),
      presetKey,
      createdAt: new Date().toISOString(),
      hiddenByVolunteer: false,
    };

    dataStore.addThankYouNote(note);

    // Create in-app notification for the volunteer
    dataStore.addNotification({
      id: `notif-${Date.now()}`,
      userId: visit.volunteerId,
      title: 'Warm Thank-You Note Received!',
      body: `You received a heartfelt thank-you note for your visit with ${seniorUser?.name || 'a community elder'}.`,
      read: false,
      createdAt: new Date().toISOString(),
    });

    return note;
  }

  public static getVolunteerThankYouNotes(volunteerId: string, includeHidden = false): ThankYouNote[] {
    return dataStore.getThankYouNotes({ toVolunteerId: volunteerId, includeHidden });
  }

  public static hideThankYouNote(noteId: string, volunteerId: string, hide = true): ThankYouNote {
    const note = dataStore.getThankYouNoteById(noteId);
    if (!note) {
      throw new Error('Thank-you note not found.');
    }
    if (note.toVolunteerId !== volunteerId) {
      throw new Error('Unauthorized to modify this thank-you note.');
    }

    const updated = dataStore.updateThankYouNote(noteId, { hiddenByVolunteer: hide });
    if (!updated) {
      throw new Error('Failed to update note.');
    }
    return updated;
  }
}

