import { beforeAll, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import SortInfoDialog from '../app/playlist/[id]/SortInfoDialog';
import { SORT_DESCRIPTIONS, SORT_MODES } from '../utils/colorSorting';

// jsdom doesn't implement modal dialogs
beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () {
        this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
        this.open = false;
    };
});

test('explains every sort option and closes', () => {
    const onClose = vi.fn();
    render(<SortInfoDialog onClose={onClose} />);

    Object.values(SORT_MODES).forEach((label) => expect(screen.getByText(label)).toBeTruthy());
    Object.values(SORT_DESCRIPTIONS).forEach((text) => expect(screen.getByText(text)).toBeTruthy());

    fireEvent.click(screen.getByLabelText('Close'));
    expect(onClose).toHaveBeenCalledOnce();
});
