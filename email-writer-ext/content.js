console.log(" Email Writer Extension - Content Script Loaded");

function createAIButton(){
    const button = document.createElement('div');
    button.className = 'T-I J-J5-Ji aoO v7 T-I-atl L3';
    button.style.marginRight = '8px';
    button.innerHTML = 'AI Reply';
    button.setAttribute('role','button');
    button.setAttribute('data-tooltip','Generate AI Reply');

    return button; // ✅ FIXED
}

function getEmailContent(){
    const selectors = [
        '.h7',
        '.a3s.aiL',
        'gmail_quote',
        '[role="presentation"]'
    ];
    for (const selector of selectors){
        const content = document.querySelector(selector); // ✅ FIXED variable
        if(content) {
            return content.innerText.trim();
        }
    }
    return ''; // ✅ FIXED
}

function findComposeToolbar(){
    const selectors = [
        '.btC',
        '.aDh',
        '[role="toolbar"]',
        '.gU.Up'
    ];
    for (const selector of selectors){
        const toolbar = document.querySelector(selector);
        if(toolbar) {
            return toolbar;
        }
    }
    return null; // ✅ FIXED
}

function createToneDropdown(){
    const select = document.createElement('select');
    select.className = 'ai-tone-dropdown';

    // ✅ Compact styling
    select.style.marginRight = '6px';
    select.style.padding = '1px 4px';
    select.style.fontSize = '11px';
    select.style.height = '24px';
    select.style.borderRadius = '4px';
    select.style.border = '1px solid #ccc';
    select.style.background = '#fff';
    select.style.cursor = 'pointer';

    const tones = ['professional', 'friendly', 'casual', 'formal'];

    tones.forEach(tone => {
        const option = document.createElement('option');
        option.value = tone;
        option.innerText = tone;
        select.appendChild(option);
    });

    return select;
}
function injectButton(){
    const existingButton = document.querySelector('.ai-reply-button');
    if(existingButton) existingButton.remove();

    const toolbar = findComposeToolbar();
    if(!toolbar) {
        console.log("Toolbar not found");
        return;
    }

    console.log("Toolbar found, creating AI button");

    const button = createAIButton();
    const toneDropdown = createToneDropdown(); // ✅ NEW
    button.classList.add('ai-reply-button');

    button.addEventListener('click', async () =>{
        try {
            button.innerHTML = 'Generating...';
            button.disabled = true;

            const emailContent = getEmailContent();
            const selectedTone = toneDropdown.value; // ✅ NEW

            const response = await fetch('http://localhost:8081/api/email/generate',{ // ✅ FIXED PORT + response
                method: 'POST',
                headers : {
                    'Content-Type' : 'application/json', // ✅ FIXED HEADER
                },
                body: JSON.stringify({
                emailContent: emailContent,
                tone: selectedTone
            })
            });

            if(!response.ok){
                throw new Error('API Request Failed');
            }

            const generatedReply = await response.text();

            const composeBox = document.querySelector('[role="textbox"][g_editable="true"]');
            if(composeBox){
                composeBox.focus();
                document.execCommand('insertText', false, generatedReply); // ✅ FIXED TYPO
            }else{
                console.error('Compose box was not found');
            }

        } catch (error) {
            console.error(error);
            alert('Failed to generate reply'); // ✅ FIXED
        } finally {
            button.innerHTML='AI Reply';
            button.disabled= false;
        }
    });

    toolbar.insertBefore(toneDropdown, toolbar.firstChild); // dropdown first
    toolbar.insertBefore(button, toolbar.firstChild); // button next
}

const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations){
        const addedNodes = Array.from(mutation.addedNodes);

        const hasComposeElements = addedNodes.some(node =>
            node.nodeType === Node.ELEMENT_NODE &&
            (node.matches('.aDh, .btC, [role="dialog"]') ||
             node.querySelector('.aDh, .btC, [role="dialog"]'))
        );

        if(hasComposeElements){
            console.log("Compose Window Detected");
            setTimeout(injectButton, 500);
        }
    }
});

observer.observe(document.body, {
    childList : true,
    subtree : true
});