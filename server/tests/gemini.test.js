const mockGenerateContent = jest.fn();

jest.mock('@google/genai', () => ({
    GoogleGenAI: jest.fn(() => ({ models: { generateContent: mockGenerateContent } })),
}));

const gemini = require('../gemini');

describe('Gemini generator response parsing', () => {
    beforeAll(() => {
        process.env.GEMINI_API_KEY = 'test-key';
    });

    beforeEach(() => {
        mockGenerateContent.mockReset();
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        console.error.mockRestore();
    });

    it('reads response.text as a property for plain text generators', async () => {
        mockGenerateContent.mockResolvedValue({ text: '  generated text  ' });
        expect(await gemini.generateHackerLeak('Dark Mode', 'DARK')).toBe('generated text');
        expect(await gemini.generateExecutionBlueprint('Title', 'Desc')).toBe('generated text');
        expect(await gemini.generateMarketingAssets('Title', 'Desc')).toBe('generated text');
        expect(await gemini.generateMidasHype('Title', 'DARK')).toBe('generated text');
    });

    it('strips markdown fences from generated MVP HTML', async () => {
        mockGenerateContent.mockResolvedValue({ text: '```html\n<h1>Hi</h1>\n```' });
        expect(await gemini.generateMVPCode('Title', 'Desc')).toBe('<h1>Hi</h1>');
    });

    it('parses JSON generators from response.text', async () => {
        const idea = { title: 'AutoCRM', ticker: 'ACRM', description: 'CRM', initial_price: 25 };
        mockGenerateContent.mockResolvedValue({ text: JSON.stringify(idea) });
        expect(await gemini.generateBusinessIdea()).toEqual(idea);

        const proposal = { title: 'Proposal', price_quote: 5000 };
        mockGenerateContent.mockResolvedValue({ text: JSON.stringify(proposal) });
        expect(await gemini.generateAgencyProposal('Retail', 'Manual work')).toEqual(proposal);

        const pitch = { is_funded: true, investment_amount: 50000 };
        mockGenerateContent.mockResolvedValue({ text: JSON.stringify(pitch) });
        expect(await gemini.generateVCPitch('Title', 'Desc')).toEqual(pitch);
    });

    it('returns null when the provider fails', async () => {
        mockGenerateContent.mockRejectedValue(new Error('boom'));
        expect(await gemini.generateBusinessIdea()).toBeNull();
    });
});
