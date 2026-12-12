document.addEventListener('DOMContentLoaded', function() {
    var feedbackButton = document.getElementById('feedback-button');
    var feedbackModal = document.getElementById('feedback-modal');
    var feedbackForm = document.getElementById('feedback-form');

    if (!feedbackButton || !feedbackModal || !feedbackForm) {
        return;
    }

    var closeButton = feedbackModal.querySelector('[data-feedback-close]');
    var status = document.getElementById('feedback-status');
    var submitButton = feedbackForm.querySelector('.feedback-form__submit');
    var defaultSubmitLabel = submitButton.textContent;

    function setStatus(message, state) {
        if (!status) {
            return;
        }

        status.textContent = message;
        status.className = 'feedback-form__status';

        if (state) {
            status.classList.add(state);
        }
    }

    function closeModal() {
        feedbackModal.close();
    }

    feedbackButton.addEventListener('click', () => feedbackModal.showModal());
    closeButton.addEventListener('click', closeModal);
    feedbackModal.addEventListener('click', event => {
        if (event.target !== feedbackModal) return;
        const bounds = feedbackModal.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) closeModal();
    });
    feedbackModal.addEventListener('close', () => setStatus(''));

    feedbackForm.addEventListener('submit', async function(event) {
        event.preventDefault();

        if (!submitButton) {
            return;
        }

        var formData = new FormData(feedbackForm);
        var endpoint = feedbackForm.dataset.endpoint;

        formData.set('_url', window.location.href);

        submitButton.disabled = true;
        submitButton.textContent = messages.sending;
        setStatus(messages.sending, 'is-pending');

        try {
            var response = await fetch(endpoint, {
                method: 'POST',
                body: formData,
                headers: {
                    Accept: 'application/json'
                }
            });

            var result = {};

            try {
                result = await response.json();
            } catch (error) {
                result = {};
            }

            if (!response.ok || result.success === false) {
                throw new Error(result.message || messages.error);
            }

            feedbackForm.reset();
            setStatus(messages.success, 'is-success');
            submitButton.textContent = messages.sent;

            window.setTimeout(function() {
                closeModal();
                submitButton.textContent = defaultSubmitLabel;
                submitButton.disabled = false;
            }, 1200);
        } catch (error) {
            submitButton.disabled = false;
            submitButton.textContent = defaultSubmitLabel;
            setStatus(messages.error, 'is-error');
        }
    });
});
