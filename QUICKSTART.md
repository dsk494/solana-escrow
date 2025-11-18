# Quick Start Guide

Get started with the Solana Escrow program in just a few steps!

## Prerequisites

Make sure you have the following installed:
- Node.js v16+
- Rust v1.70.0+
- Solana CLI v1.18.0+
- Anchor CLI v0.31.1

## Installation

```bash
# Clone or navigate to the project
cd escrow

# Install dependencies
npm install

# Build the program
anchor build
```

## Running Tests

The escrow program comes with a comprehensive test suite:

```bash
# Run all tests (starts local validator automatically)
anchor test

# Run tests with detailed logs
ANCHOR_LOG=true anchor test
```

## What the Tests Do

✅ **Initialize Escrow**: Creates an escrow and deposits 1000 tokens of Token A, expecting 500 tokens of Token B in return

✅ **Exchange Escrow**: A taker completes the trade by providing 500 Token B and receiving 1000 Token A

✅ **Cancel Escrow**: The initializer cancels the escrow and retrieves their deposited tokens

✅ **Prevent Unauthorized Cancellation**: Ensures only the initializer can cancel their own escrow

## Test Results

All 4 tests passing:
- ✅ Initializes escrow
- ✅ Exchanges escrow  
- ✅ Cancels escrow
- ✅ Prevents unauthorized cancellation

## Program Structure

```
escrow/
├── programs/
│   └── escrow/
│       └── src/
│           └── lib.rs          # Main program logic
├── tests/
│   └── escrow.ts              # Comprehensive test suite
├── Anchor.toml                # Anchor configuration
└── README.md                  # Full documentation
```

## Key Features

🔒 **Secure**: Uses Program Derived Addresses (PDAs) for vault control

⚡ **Efficient**: Atomic operations ensure all-or-nothing execution

✅ **Battle-tested**: Comprehensive test coverage

🎯 **Simple API**: Only 3 instructions (initialize, exchange, cancel)

## Next Steps

1. **Deploy to Devnet**:
   ```bash
   anchor deploy --provider.cluster devnet
   ```

2. **Update Program ID**: After deployment, update the program ID in `Anchor.toml` and `lib.rs`

3. **Build Your App**: Use the example code in `README.md` to integrate the escrow into your application

## Need Help?

- Check out the full [README.md](./README.md) for detailed documentation
- Review the test suite in [tests/escrow.ts](./tests/escrow.ts) for usage examples
- Read the program code in [programs/escrow/src/lib.rs](./programs/escrow/src/lib.rs)

Happy building! 🚀

