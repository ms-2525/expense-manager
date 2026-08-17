import { formFooterCancelLeave } from '@/ui/navigation/formFooterCancelLeave';

describe('formFooterCancelLeave', () => {
  it('asks via requestLeave and then uses onCancel when present', () => {
    const onCancel = jest.fn();
    const goBack = jest.fn();
    const requestLeave = jest.fn((leave: () => void) => leave());

    formFooterCancelLeave({ requestLeave, onCancel, goBack });

    expect(requestLeave).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(goBack).not.toHaveBeenCalled();
  });

  it('falls back to goBack when onCancel is omitted', () => {
    const goBack = jest.fn();
    const requestLeave = jest.fn((leave: () => void) => leave());

    formFooterCancelLeave({ requestLeave, goBack });

    expect(goBack).toHaveBeenCalledTimes(1);
  });
});
