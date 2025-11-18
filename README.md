# Solana Escrow Program

A secure and efficient escrow program built with Anchor framework for the Solana blockchain. This program enables trustless token exchanges between two parties.

## 🤝 What is an Escrow Token Swap?

An **escrow token swap** is a safe way to trade tokens with strangers using a smart contract as a neutral middleman.

### The Problem
Imagine Alice wants to trade 1000 Token A for Bob's 500 Token B. Without escrow:
- ❌ If Alice sends first → Bob could disappear with her tokens
- ❌ If Bob sends first → Alice could disappear with his tokens
- ❌ Nobody wants to go first!

### The Solution: Smart Contract Escrow
```
1. Alice locks 1000 Token A in a secure vault (controlled by code, not humans)
2. Bob sees the offer and accepts
3. Bob sends 500 Token B → Alice
4. Vault releases 1000 Token A → Bob
5. ✅ Both transfers happen atomically (together or not at all)
```

**Key Benefits**:
- 🔒 **Trustless**: No need to trust the other party
- ⚡ **Atomic**: Both transfers happen together or fail together
- 🛡️ **Secure**: Tokens locked in PDA vault (no private key exists)
- 🚫 **Cancellable**: Get your tokens back if nobody accepts
- 💰 **Cheap**: Only blockchain fees, no middleman

## Overview

This escrow program allows users to:
1. **Initialize** an escrow by depositing tokens and specifying what they want in return
2. **Exchange** tokens when another party accepts the trade
3. **Cancel** the escrow and retrieve their deposited tokens

## How It Works

### Initialize Escrow
- The initializer deposits Token A into a vault
- They specify how much of Token B they want in return
- An escrow account is created with PDA (Program Derived Address)
- Tokens are held securely in a vault controlled by the program

### Exchange
- A taker can complete the trade by providing the requested tokens
- The taker sends Token B to the initializer
- The initializer's Token A is transferred from the vault to the taker
- The escrow account is closed and rent is returned to the initializer

### Cancel
- Only the initializer can cancel the escrow
- Tokens are returned from the vault to the initializer
- The escrow account is closed

## Program Structure

### Instructions

1. **initialize(amount: u64, taker_amount: u64)**
   - `amount`: Amount of tokens the initializer deposits
   - `taker_amount`: Amount of tokens the initializer expects in return

2. **exchange()**
   - Completes the token swap between initializer and taker

3. **cancel()**
   - Cancels the escrow and returns tokens to the initializer

### Accounts

**Escrow Account**
- `initializer`: Public key of the user who created the escrow
- `initializer_token_account`: Token account where initializer deposited from
- `initializer_amount`: Amount deposited by initializer
- `taker_amount`: Amount expected from taker
- `bump`: Bump seed for PDA derivation

## Setup & Installation

### Prerequisites
- Node.js v16 or higher
- Rust v1.70.0 or higher
- Solana CLI v1.18.0 or higher
- Anchor CLI v0.31.1

### Install Dependencies

```bash
# Install Node dependencies
yarn install

# Build the program
anchor build

# Deploy to localnet
anchor deploy

# Run tests
anchor test
```

## Testing

The test suite includes:
- ✅ Escrow initialization
- ✅ Successful token exchange
- ✅ Escrow cancellation
- ✅ Unauthorized cancellation prevention

Run tests with:
```bash
anchor test
```

Or run with detailed logs:
```bash
anchor test -- --features "test-bpf"
```

## Security Features

- **PDA-based vault**: Tokens are stored in a Program Derived Address, ensuring only the program can move them
- **Authorization checks**: Only the initializer can cancel the escrow
- **Account validation**: Anchor's account constraints ensure correct account ownership and derivation
- **Atomic operations**: All token transfers happen atomically - either all succeed or all fail

## Program Architecture

```
┌─────────────┐           ┌─────────────┐
│ Initializer │           │    Taker    │
└──────┬──────┘           └──────┬──────┘
       │                         │
       │ 1. Initialize           │
       │    (Deposit Token A)    │
       ├────────────────────────►│
       │                         │
       │                   2. Exchange
       │                    (Send Token B,
       │                  Receive Token A)
       │◄────────────────────────┤
       │                         │
       │   OR                    │
       │                         │
       │ 3. Cancel               │
       │    (Retrieve Token A)   │
       │                         │
       └─────────────────────────┘
```

## Example Usage

```typescript
import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Escrow } from "../target/types/escrow";

// Initialize escrow
const [escrow] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from("escrow"), initializer.publicKey.toBuffer()],
  program.programId
);

const [vault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from("vault"), escrow.toBuffer()],
  program.programId
);

await program.methods
  .initialize(
    new anchor.BN(1000), // amount to deposit
    new anchor.BN(500)   // amount expected in return
  )
  .accounts({
    initializer: initializer.publicKey,
    initializerDepositTokenAccount: initializerTokenAccountA,
    escrow: escrow,
    vault: vault,
    systemProgram: anchor.web3.SystemProgram.programId,
    tokenProgram: TOKEN_PROGRAM_ID,
  })
  .signers([initializer])
  .rpc();

// Exchange
await program.methods
  .exchange()
  .accounts({
    taker: taker.publicKey,
    takerDepositTokenAccount: takerTokenAccountB,
    takerReceiveTokenAccount: takerTokenAccountA,
    initializer: initializer.publicKey,
    initializerReceiveTokenAccount: initializerTokenAccountB,
    escrow: escrow,
    vault: vault,
    tokenProgram: TOKEN_PROGRAM_ID,
  })
  .signers([taker])
  .rpc();
```

## Development

### Build
```bash
anchor build
```

### Test
```bash
anchor test
```

### Deploy
```bash
# Deploy to devnet
anchor deploy --provider.cluster devnet

# Deploy to mainnet
anchor deploy --provider.cluster mainnet
```

## Program ID

The program ID is defined in `Anchor.toml` and `lib.rs`:
```
A9ziGCHL75VVA8aEstCiL5HFGrBTFAm2SogcY2jKsDB8
```

After deployment, update this ID in both files.

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Resources

- [Anchor Documentation](https://www.anchor-lang.com/)
- [Solana Documentation](https://docs.solana.com/)
- [SPL Token Documentation](https://spl.solana.com/token)

